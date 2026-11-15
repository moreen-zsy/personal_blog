import fs from "fs";
import path from "path";
import createHttpError from "http-errors";
import db from "../models/index.cjs";
import { bookDao, type BookListQuery } from "../dao/book.dao.js";
import { shelfDao } from "../dao/shelf.dao.js";
import { interactionDao } from "../dao/interaction.dao.js";
import { interactionService } from "./interaction.service.js";
import { refreshBookCategoryCounts } from "./bookCategory.service.js";
import {
  BOOK_STATUS,
  INTERACTION_ACTION,
  INTERACTION_TARGET,
  ROLE,
} from "../config/constants.js";
import logger from "../utils/logger.js";

const { Book } = db;

export interface Actor {
  id: number | bigint;
  role: number;
}

const toPlain = (row: any) => (row?.toJSON ? row.toJSON() : row);

const isSameId = (a: any, b: any) => String(a) === String(b);

const assertBookExists = async (bookId: number | bigint) => {
  const book = await bookDao.findById(bookId);
  if (!book) {
    throw createHttpError(404, "书籍不存在", { code: "BOOK_NOT_FOUND" });
  }
  return book;
};

const assertManageable = (book: any, actor: Actor) => {
  if (!isSameId(book.ownerId, actor.id) && actor.role !== ROLE.ADMIN) {
    throw createHttpError(403, "无权操作该书籍", { code: "BOOK_FORBIDDEN" });
  }
};

/** 已下架/回收站的书籍只有作者本人和管理员可见 */
const assertVisible = (book: any, viewer?: Actor) => {
  if (book.status === BOOK_STATUS.PUBLISHED) return;
  if (viewer && (isSameId(book.ownerId, viewer.id) || viewer.role === ROLE.ADMIN))
    return;
  throw createHttpError(404, "书籍不存在", { code: "BOOK_NOT_FOUND" });
};

const decorate = async (rows: any[], userId?: number | bigint) => {
  const list = rows.map(toPlain);
  if (!userId || list.length === 0) {
    return list.map((book) => ({ ...book, liked: false, favorited: false }));
  }
  const states = await interactionDao.findStates(
    userId,
    INTERACTION_TARGET.BOOK,
    list.map((book) => book.id)
  );
  return list.map((book) => ({
    ...book,
    liked: states.liked.has(String(book.id)),
    favorited: states.favorited.has(String(book.id)),
  }));
};

const attachShelf = (rows: any[], shelfRows: any[]) => {
  const shelfByBook = new Map(
    shelfRows.map((row) => [String(row.bookId), row])
  );
  return rows.map((book) => {
    const shelf = shelfByBook.get(String(book.id));
    return {
      ...book,
      shelf: shelf
        ? {
            readingStatus: shelf.readingStatus,
            rating: shelf.rating,
            lastChapterId: shelf.lastChapterId,
            progress: shelf.progress,
          }
        : null,
    };
  });
};

export const bookService = {
  getList: async (
    query: BookListQuery = {},
    page = 1,
    pageSize = 20,
    userId?: number | bigint
  ) => {
    const result = await bookDao.findPublished(query, page, pageSize);
    return { rows: await decorate(result.rows, userId), count: result.count };
  },

  /** 个人书籍管理：当前用户上传的全部书籍（含草稿/回收站） */
  getMine: async (
    userId: number | bigint,
    query: BookListQuery = {},
    page = 1,
    pageSize = 15
  ) => {
    const result = await bookDao.findManageable(
      { ...query, ownerId: userId },
      page,
      pageSize
    );
    return { rows: await decorate(result.rows, userId), count: result.count };
  },

  /** 管理员书籍管理：全部用户、全部状态 */
  getAdminList: async (
    query: BookListQuery = {},
    page = 1,
    pageSize = 15,
    userId?: number | bigint
  ) => {
    const result = await bookDao.findManageable(query, page, pageSize);
    return { rows: await decorate(result.rows, userId), count: result.count };
  },

  /** 我的书架：我上传的 + 我收藏的 + 设置过阅读状态的 */
  getShelf: async (
    userId: number | bigint,
    query: BookListQuery & { readingStatus?: number } = {},
    page = 1,
    pageSize = 20
  ) => {
    const [owned, favorited, shelves] = await Promise.all([
      Book.findAll({
        where: { ownerId: userId },
        attributes: ["id"],
        raw: true,
      }) as Promise<any[]>,
      interactionDao.findTargetIds(
        userId,
        INTERACTION_TARGET.BOOK,
        INTERACTION_ACTION.FAVORITE
      ),
      shelfDao.findAllByUser(userId),
    ]);

    const idMap = new Map<string, any>();
    for (const id of [
      ...owned.map((row) => row.id),
      ...favorited,
      ...shelves.map((row: any) => row.bookId),
    ]) {
      idMap.set(String(id), id);
    }

    if (query.readingStatus !== undefined) {
      const allowed = new Set(
        shelves
          .filter((row: any) => row.readingStatus === query.readingStatus)
          .map((row: any) => String(row.bookId))
      );
      for (const key of Array.from(idMap.keys())) {
        if (!allowed.has(key)) idMap.delete(key);
      }
    }

    const ids = Array.from(idMap.values());

    if (ids.length === 0) {
      return { rows: [], count: 0 };
    }

    const result = await bookDao.findByIdsPaged(ids, query, page, pageSize);
    const rows = attachShelf(await decorate(result.rows, userId), shelves);
    return { rows, count: result.count };
  },

  getDetail: async (bookId: number | bigint, viewer?: Actor) => {
    const book = await bookDao.findById(bookId);
    if (!book) {
      throw createHttpError(404, "书籍不存在", { code: "BOOK_NOT_FOUND" });
    }
    assertVisible(book, viewer);

    const [volumes, chapters] = await Promise.all([
      bookDao.findVolumes(bookId),
      bookDao.findChapterMetas(bookId),
    ]);

    // 按全书阅读顺序组织目录：卷节点在它的第一章处插入
    const volumeNodes = new Map<string, any>();
    const toc: any[] = [];
    for (const volume of volumes) {
      const node = { type: "volume", id: volume.id, title: volume.title, children: [] };
      volumeNodes.set(String(volume.id), node);
    }
    for (const chapter of chapters) {
      const meta = {
        type: "chapter",
        id: chapter.id,
        title: chapter.title,
        slug: chapter.slug,
        sortOrder: chapter.sortOrder,
        wordCount: chapter.wordCount,
        headings: chapter.headings ?? [],
      };
      if (chapter.volumeId) {
        const node = volumeNodes.get(String(chapter.volumeId));
        if (node) {
          if (!toc.includes(node)) toc.push(node);
          node.children.push(meta);
          continue;
        }
      }
      toc.push(meta);
    }

    const [decorated, shelf] = await Promise.all([
      decorate([book], viewer?.id),
      viewer ? shelfDao.findByUserBook(viewer.id, bookId) : Promise.resolve(null),
    ]);

    return {
      ...decorated[0],
      volumes: volumes.map(toPlain),
      chapterCount: chapters.length,
      toc,
      shelf: shelf
        ? {
            readingStatus: shelf.readingStatus,
            rating: shelf.rating,
            lastChapterId: shelf.lastChapterId,
            progress: shelf.progress,
          }
        : null,
      firstChapter: chapters[0]
        ? { id: chapters[0].id, title: chapters[0].title, slug: chapters[0].slug }
        : null,
    };
  },

  getBySlug: async (slug: string, viewer?: Actor) => {
    const book = await bookDao.findBySlug(slug);
    if (!book) {
      throw createHttpError(404, "书籍不存在", { code: "BOOK_NOT_FOUND" });
    }
    return bookService.getDetail(book.id, viewer);
  },

  getChapter: async (
    bookId: number | bigint,
    chapterId: number | bigint,
    viewer?: Actor
  ) => {
    const chapter = await bookDao.findChapter(bookId, chapterId);
    if (!chapter) {
      throw createHttpError(404, "章节不存在", { code: "CHAPTER_NOT_FOUND" });
    }
    assertVisible((chapter as any).book, viewer);

    const [prev, next] = await Promise.all([
      bookDao.findPrevChapter(bookId, chapter.sortOrder),
      bookDao.findNextChapter(bookId, chapter.sortOrder),
    ]);

    return {
      chapter: toPlain(chapter),
      book: toPlain((chapter as any).book),
      prev: prev ? toPlain(prev) : null,
      next: next ? toPlain(next) : null,
    };
  },

  update: async (
    bookId: number | bigint,
    data: Record<string, any>,
    actor: Actor
  ) => {
    const book = await assertBookExists(bookId);
    assertManageable(book, actor);

    const updateData: Record<string, any> = { ...data };
    if (data.status === BOOK_STATUS.PUBLISHED && !book.publishedAt) {
      updateData.publishedAt = new Date();
    }
    if (data.status === BOOK_STATUS.RECYCLED) {
      updateData.publishedAt = null;
    }

    await bookDao.update(bookId, updateData);
    if (data.categoryId !== undefined || data.status !== undefined) {
      await refreshBookCategoryCounts();
    }
    return bookDao.findById(bookId);
  },

  /** 软删除：移入回收站 */
  delete: async (bookId: number | bigint, actor: Actor) => {
    const book = await assertBookExists(bookId);
    assertManageable(book, actor);
    await bookDao.update(bookId, {
      status: BOOK_STATUS.RECYCLED,
      publishedAt: null,
    });
    await refreshBookCategoryCounts();
  },

  restore: async (bookId: number | bigint, actor: Actor) => {
    const book = await assertBookExists(bookId);
    assertManageable(book, actor);
    await bookDao.update(bookId, {
      status: BOOK_STATUS.PUBLISHED,
      publishedAt: (book as any).publishedAt ?? new Date(),
    });
    await refreshBookCategoryCounts();
  },

  forceDelete: async (bookId: number | bigint, actor: Actor) => {
    const book = await assertBookExists(bookId);
    assertManageable(book, actor);

    await interactionDao.removeByTarget(INTERACTION_TARGET.BOOK, bookId);
    // volumes / chapters / shelves 由外键级联删除
    await bookDao.deleteById(bookId);
    await refreshBookCategoryCounts();

    // 清理书籍资源目录（源文件与图片）
    try {
      const dir = path.join(process.cwd(), "uploads", "books", String(bookId));
      if (fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    } catch (err) {
      logger.warn(`清理书籍 ${bookId} 资源目录失败:`, err);
    }
  },

  setShelf: async (
    userId: number | bigint,
    bookId: number | bigint,
    data: { readingStatus?: number | null; rating?: number | null }
  ) => {
    const book = await assertBookExists(bookId);
    if (book.status !== BOOK_STATUS.PUBLISHED) {
      throw createHttpError(404, "书籍不存在", { code: "BOOK_NOT_FOUND" });
    }
    const row = await shelfDao.upsert(userId, bookId, data);
    return toPlain(row);
  },

  removeShelf: async (userId: number | bigint, bookId: number | bigint) => {
    await shelfDao.remove(userId, bookId);
  },

  like: async (bookId: number | bigint, userId: number | bigint) => {
    const book = await assertBookExists(bookId);
    if (book.status !== BOOK_STATUS.PUBLISHED) {
      throw createHttpError(404, "书籍不存在", { code: "BOOK_NOT_FOUND" });
    }
    return interactionService.add(
      INTERACTION_TARGET.BOOK,
      bookId,
      INTERACTION_ACTION.LIKE,
      userId
    );
  },

  unlike: (bookId: number | bigint, userId: number | bigint) =>
    interactionService.remove(
      INTERACTION_TARGET.BOOK,
      bookId,
      INTERACTION_ACTION.LIKE,
      userId
    ),

  favorite: async (bookId: number | bigint, userId: number | bigint) => {
    const book = await assertBookExists(bookId);
    if (book.status !== BOOK_STATUS.PUBLISHED) {
      throw createHttpError(404, "书籍不存在", { code: "BOOK_NOT_FOUND" });
    }
    return interactionService.add(
      INTERACTION_TARGET.BOOK,
      bookId,
      INTERACTION_ACTION.FAVORITE,
      userId
    );
  },

  unfavorite: (bookId: number | bigint, userId: number | bigint) =>
    interactionService.remove(
      INTERACTION_TARGET.BOOK,
      bookId,
      INTERACTION_ACTION.FAVORITE,
      userId
    ),

  recordView: (bookId: number | bigint, visitor: string) =>
    interactionService.recordView(INTERACTION_TARGET.BOOK, bookId, visitor),
};

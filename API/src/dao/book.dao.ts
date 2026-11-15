import { Op, type WhereOptions } from "sequelize";
import db from "../models/index.cjs";
import { BOOK_STATUS } from "../config/constants.js";

const { Book, BookVolume, BookChapter, BookCategory, User } = db;

export interface BookListQuery {
  sort?: "latest" | "like" | "favorite" | "views";
  keyword?: string;
  categoryId?: number | bigint;
  ownerId?: number | bigint;
  status?: number;
}

const publicAttributes = { exclude: ["sourcePath"] };

const buildOrder = (sort: BookListQuery["sort"] = "latest") => {
  switch (sort) {
    case "like":
      return [
        ["likeCount", "DESC"],
        ["publishedAt", "DESC"],
      ];
    case "favorite":
      return [
        ["favoriteCount", "DESC"],
        ["publishedAt", "DESC"],
      ];
    case "views":
      return [
        ["viewCount", "DESC"],
        ["publishedAt", "DESC"],
      ];
    default:
      return [
        ["publishedAt", "DESC"],
        ["id", "DESC"],
      ];
  }
};

const ownerInclude = {
  model: User,
  as: "owner",
  attributes: ["id", "username", "nickname", "avatar"],
};

const categoryInclude = {
  model: BookCategory,
  as: "category",
  attributes: ["id", "name", "slug"],
};

const buildWhere = (query: BookListQuery = {}): WhereOptions => {
  const where: any = {};
  if (query.status !== undefined) where.status = query.status;
  if (query.ownerId) where.ownerId = query.ownerId;
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.keyword) {
    where[Op.or as any] = [
      { title: { [Op.like]: `%${query.keyword}%` } },
      { author: { [Op.like]: `%${query.keyword}%` } },
      { summary: { [Op.like]: `%${query.keyword}%` } },
    ];
  }
  return where;
};

export const bookDao = {
  findById: (id: number | bigint) =>
    Book.findByPk(id, {
      attributes: publicAttributes,
      include: [ownerInclude as any, categoryInclude as any],
    }),

  findBySlug: (slug: string) =>
    Book.findOne({
      where: { slug, status: BOOK_STATUS.PUBLISHED },
      attributes: publicAttributes,
      include: [ownerInclude as any, categoryInclude as any],
    }),

  findPublished: (query: BookListQuery = {}, page = 1, pageSize = 20) =>
    Book.findAndCountAll({
      where: buildWhere({ ...query, status: BOOK_STATUS.PUBLISHED }),
      attributes: publicAttributes,
      include: [ownerInclude as any, categoryInclude as any],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      order: buildOrder(query.sort) as any,
    }),

  /** 管理视角：可查所有状态（我的书籍 / 管理员书籍列表） */
  findManageable: (query: BookListQuery = {}, page = 1, pageSize = 20) =>
    Book.findAndCountAll({
      where: buildWhere(query),
      attributes: publicAttributes,
      include: [ownerInclude as any, categoryInclude as any],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      order: buildOrder(query.sort) as any,
    }),

  findByIds: (ids: (number | bigint)[], sort: BookListQuery["sort"] = "latest") =>
    Book.findAll({
      where: { id: ids as any, status: BOOK_STATUS.PUBLISHED },
      attributes: publicAttributes,
      include: [ownerInclude as any, categoryInclude as any],
      order: buildOrder(sort) as any,
    }),

  findByIdsPaged: (
    ids: (number | bigint)[],
    query: BookListQuery = {},
    page = 1,
    pageSize = 20
  ) =>
    Book.findAndCountAll({
      where: { id: ids as any, status: BOOK_STATUS.PUBLISHED },
      attributes: publicAttributes,
      include: [ownerInclude as any, categoryInclude as any],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      order: buildOrder(query.sort) as any,
    }),

  findRankedIds: async (sort: BookListQuery["sort"] = "latest") => {
    const rows = await Book.findAll({
      where: { status: BOOK_STATUS.PUBLISHED },
      attributes: ["id"],
      order: buildOrder(sort) as any,
      raw: true,
    });
    return (rows as any[]).map((row) => row.id as bigint);
  },

  findVolumes: (bookId: number | bigint) =>
    BookVolume.findAll({
      where: { bookId },
      order: [["sortOrder", "ASC"]],
    }),

  findChapterMetas: (bookId: number | bigint) =>
    BookChapter.findAll({
      where: { bookId },
      attributes: [
        "id",
        "bookId",
        "volumeId",
        "title",
        "slug",
        "sortOrder",
        "headings",
        "wordCount",
      ],
      order: [["sortOrder", "ASC"]],
    }),

  findChapter: (bookId: number | bigint, chapterId: number | bigint) =>
    BookChapter.findOne({
      where: { id: chapterId, bookId },
      include: [
        {
          model: Book,
          as: "book",
          attributes: ["id", "slug", "title", "status", "ownerId"],
        },
      ],
    }),

  findPrevChapter: (bookId: number | bigint, sortOrder: number) =>
    BookChapter.findOne({
      where: { bookId, sortOrder: { [Op.lt]: sortOrder } },
      attributes: ["id", "title", "slug", "sortOrder"],
      order: [["sortOrder", "DESC"]],
    }),

  findNextChapter: (bookId: number | bigint, sortOrder: number) =>
    BookChapter.findOne({
      where: { bookId, sortOrder: { [Op.gt]: sortOrder } },
      attributes: ["id", "title", "slug", "sortOrder"],
      order: [["sortOrder", "ASC"]],
    }),

  create: (data: any) => Book.create(data),

  update: (id: number | bigint, data: any) => Book.update(data, { where: { id } }),

  deleteById: (id: number | bigint) => Book.destroy({ where: { id } }),

  incrementViewCount: (id: number | bigint) =>
    Book.increment("viewCount", { where: { id } }),

  incrementLikeCount: (id: number | bigint) =>
    Book.increment("likeCount", { where: { id } }),

  decrementLikeCount: (id: number | bigint) =>
    Book.decrement("likeCount", {
      where: { id, likeCount: { [Op.gt]: 0 } } as any,
    }),

  incrementFavoriteCount: (id: number | bigint) =>
    Book.increment("favoriteCount", { where: { id } }),

  decrementFavoriteCount: (id: number | bigint) =>
    Book.decrement("favoriteCount", {
      where: { id, favoriteCount: { [Op.gt]: 0 } } as any,
    }),

  bulkCreateVolumes: (rows: any[], transaction?: any) =>
    BookVolume.bulkCreate(rows, { transaction }),

  bulkCreateChapters: (rows: any[], transaction?: any) =>
    BookChapter.bulkCreate(rows, { transaction }),

  countPublished: () => Book.count({ where: { status: BOOK_STATUS.PUBLISHED } }),
};

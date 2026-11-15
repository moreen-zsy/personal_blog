import createHttpError from "http-errors";
import db from "../models/index.cjs";
import { bookCategoryDao } from "../dao/bookCategory.dao.js";
import { delCachePattern } from "../utils/cache.js";
import { makeSlug } from "../utils/slug.js";

const { sequelize, BookCategory } = db;

export interface BookCategoryDto {
  name: string;
  description?: string;
  sortOrder?: number;
}

const makeCategorySlug = (name: string) => makeSlug(name, "book-category", 50);

/** 全量回写书籍分类计数，避免增减法漂移 */
export const refreshBookCategoryCounts = async () => {
  const [rows] = await sequelize.query(
    `SELECT category_id AS categoryId, COUNT(*) AS cnt
     FROM books
     WHERE status = 1 AND category_id IS NOT NULL
     GROUP BY category_id`
  );
  await BookCategory.update({ bookCount: 0 }, { where: {} });
  for (const row of rows as any[]) {
    await BookCategory.update(
      { bookCount: Number(row.cnt) },
      { where: { id: row.categoryId } }
    );
  }
};

export const bookCategoryService = {
  getList: async () => {
    await refreshBookCategoryCounts();
    return bookCategoryDao.findAll();
  },

  getById: async (id: number | bigint) => {
    const category = await bookCategoryDao.findById(id);
    if (!category) {
      throw createHttpError(404, "书籍分类不存在", {
        code: "BOOK_CATEGORY_NOT_FOUND",
      });
    }
    return category;
  },

  create: async (dto: BookCategoryDto) => {
    let slug = makeCategorySlug(dto.name);
    if (await bookCategoryDao.findBySlug(slug)) {
      slug = `${slug}-${Date.now()}`;
    }
    const category = await bookCategoryDao.create({
      name: dto.name,
      slug,
      description: dto.description || null,
      sortOrder: dto.sortOrder ?? 0,
      bookCount: 0,
    });
    await delCachePattern("api:GET:/api/books*");
    return category;
  },

  update: async (id: number | bigint, dto: Partial<BookCategoryDto>) => {
    const category = await bookCategoryService.getById(id);
    const data: any = { ...dto };
    if (dto.name && dto.name !== category.name) {
      let slug = makeCategorySlug(dto.name);
      const exist = await bookCategoryDao.findBySlug(slug);
      if (exist && String(exist.id) !== String(id)) {
        slug = `${slug}-${Date.now()}`;
      }
      data.slug = slug;
    }
    await bookCategoryDao.update(id, data);
    await delCachePattern("api:GET:/api/books*");
    return bookCategoryDao.findById(id);
  },

  delete: async (id: number | bigint) => {
    await bookCategoryService.getById(id);
    // books.category_id 外键为 SET NULL，删除分类不会影响书籍本身
    await bookCategoryDao.deleteById(id);
    await delCachePattern("api:GET:/api/books*");
  },
};

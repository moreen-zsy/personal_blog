import db from "../models/index.cjs";

const { BookCategory } = db;

export const bookCategoryDao = {
  findAll: () =>
    BookCategory.findAll({ order: [["sortOrder", "ASC"], ["id", "ASC"]] }),

  findById: (id: number | bigint) => BookCategory.findByPk(id),

  findBySlug: (slug: string) => BookCategory.findOne({ where: { slug } }),

  create: (data: any) => BookCategory.create(data),

  update: (id: number | bigint, data: any) =>
    BookCategory.update(data, { where: { id } }),

  deleteById: (id: number | bigint) => BookCategory.destroy({ where: { id } }),

  countBooks: async (id: number | bigint) => {
    const { Book } = db;
    return Book.count({ where: { categoryId: id, status: 1 } });
  },
};

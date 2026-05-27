import { Op, type WhereOptions } from "sequelize";
import db from "../models/index.cjs";

const { Category, Article } = db;

export interface CategoryQuery {
  keyword?: string;
  parentId?: number | bigint | null;
}

export const categoryDao = {
  findById: (id: number | bigint) =>
    Category.findByPk(id, {
      include: [
        { model: Category, as: "children" },
      ],
    }),

  findBySlug: (slug: string) =>
    Category.findOne({
      where: { slug },
      include: [
        { model: Category, as: "children" },
      ],
    }),

  findAll: (query: CategoryQuery = {}) => {
    const where: WhereOptions = {};

    if (query.parentId !== undefined) where.parentId = query.parentId;
    if (query.keyword) {
      where[Op.or as any] = [
        { name: { [Op.like]: `%${query.keyword}%` } },
        { description: { [Op.like]: `%${query.keyword}%` } },
      ];
    }

    return Category.findAll({
      where,
      include: [
        { model: Category, as: "children" },
      ],
      order: [
        ["sortOrder", "ASC"],
        ["createdAt", "DESC"],
      ],
    });
  },

  findWithArticleCount: () =>
    Category.findAll({
      attributes: {
        include: [
          [db.sequelize.fn("COUNT", db.sequelize.col("articles.id")), "articleCount"],
        ],
      },
      include: [
        {
          model: Article,
          as: "articles",
          where: { status: 1 },
          required: false,
          attributes: [],
        },
      ],
      group: ["Category.id"],
      order: [["sortOrder", "ASC"]],
    }),

  create: (data: any) => Category.create(data),

  update: (id: number | bigint, data: any) =>
    Category.update(data, { where: { id } }),

  updateArticleCount: (id: number | bigint, count: number) =>
    Category.update({ articleCount: count }, { where: { id } }),

  deleteById: (id: number | bigint) =>
    Category.destroy({ where: { id } }),
};

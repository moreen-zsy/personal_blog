import { Op, type WhereOptions } from "sequelize";
import db from "../models/index.cjs";

const { Tag, Article, Category } = db;

export interface TagQuery {
  keyword?: string;
  categoryId?: number | bigint;
}

export const tagDao = {
  findById: (id: number | bigint) =>
    Tag.findByPk(id),

  findBySlug: (slug: string) =>
    Tag.findOne({ where: { slug } }),

  findByName: (name: string) =>
    Tag.findOne({ where: { name } }),

  findAll: (query: TagQuery = {}, page = 1, pageSize = 50) => {
    const where: WhereOptions = {};

    if (query.keyword) {
      where[Op.or as any] = [
        { name: { [Op.like]: `%${query.keyword}%` } },
        { slug: { [Op.like]: `%${query.keyword}%` } },
      ];
    }
    if (query.categoryId !== undefined) {
      where.categoryId = query.categoryId;
    }

    return Tag.findAndCountAll({
      where,
      include: [
        {
          model: Category,
          as: "category",
          attributes: ["id", "name", "slug"],
        },
      ],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      order: [["articleCount", "DESC"], ["createdAt", "DESC"]],
    });
  },

  findAllForCloud: () =>
    Tag.findAll({
      attributes: ["id", "name", "slug", "color", "categoryId", "articleCount"],
      include: [
        {
          model: Category,
          as: "category",
          attributes: ["id", "name", "slug"],
        },
      ],
      order: [["articleCount", "DESC"]],
    }),

  create: (data: any) => Tag.create(data),

  update: (id: number | bigint, data: any) =>
    Tag.update(data, { where: { id } }),

  incrementArticleCount: (id: number | bigint) =>
    Tag.increment("articleCount", { where: { id } }),

  decrementArticleCount: (id: number | bigint) =>
    Tag.decrement("articleCount", { where: { id } }),

  deleteById: (id: number | bigint) =>
    Tag.destroy({ where: { id } }),

  bulkCreate: (data: any[]) =>
    Tag.bulkCreate(data, { ignoreDuplicates: true }),
};

import { Op, type WhereOptions } from "sequelize";
import db from "../models/index.cjs";

const { Link } = db;

export interface LinkQuery {
  status?: number;
  keyword?: string;
}

export const linkDao = {
  findById: (id: number | bigint) => Link.findByPk(id),

  findAll: (query: LinkQuery = {}) => {
    const where: WhereOptions = {};

    if (query.status !== undefined) where.status = query.status;
    if (query.keyword) {
      where[Op.or as any] = [
        { name: { [Op.like]: `%${query.keyword}%` } },
        { url: { [Op.like]: `%${query.keyword}%` } },
        { description: { [Op.like]: `%${query.keyword}%` } },
      ];
    }

    return Link.findAll({
      where,
      order: [
        ["sortOrder", "ASC"],
        ["createdAt", "DESC"],
      ],
    });
  },

  findEnabled: () =>
    Link.findAll({
      where: { status: 1 },
      order: [
        ["sortOrder", "ASC"],
        ["createdAt", "DESC"],
      ],
    }),

  create: (data: any) => Link.create(data),

  update: (id: number | bigint, data: any) =>
    Link.update(data, { where: { id } }),

  updateStatus: (id: number | bigint, status: number) =>
    Link.update({ status }, { where: { id } }),

  deleteById: (id: number | bigint) =>
    Link.destroy({ where: { id } }),
};

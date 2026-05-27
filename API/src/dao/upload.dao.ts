import { Op, type WhereOptions } from "sequelize";
import db from "../models/index.cjs";

const { Upload, User } = db;

export interface UploadQuery {
  module?: string;
  userId?: number | bigint;
  keyword?: string;
}

export const uploadDao = {
  findById: (id: number | bigint) =>
    Upload.findByPk(id, {
      include: [{ model: User, as: "user", attributes: ["id", "username", "nickname"] }],
    }),

  findAll: (query: UploadQuery = {}, page = 1, pageSize = 20) => {
    const where: WhereOptions = {};

    if (query.module) where.module = query.module;
    if (query.userId) where.userId = query.userId;
    if (query.keyword) {
      where.originalName = { [Op.like]: `%${query.keyword}%` };
    }

    return Upload.findAndCountAll({
      where,
      include: [{ model: User, as: "user", attributes: ["id", "username", "nickname"] }],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      order: [["createdAt", "DESC"]],
    });
  },

  create: (data: any) => Upload.create(data),

  deleteById: (id: number | bigint) =>
    Upload.destroy({ where: { id } }),

  deleteByIds: (ids: (number | bigint)[]) =>
    Upload.destroy({ where: { id: { [Op.in]: ids } } }),
};

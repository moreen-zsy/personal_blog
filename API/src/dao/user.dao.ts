import { Op, type WhereOptions } from "sequelize";
import db = require("../models/index.cjs");

const { User } = db;

export interface UserQuery {
  username?: string;
  email?: string;
  role?: number;
  status?: number;
  keyword?: string;
}

export const userDao = {
  findById: (id: number | bigint) =>
    User.findByPk(id, {
      attributes: { exclude: ["password"] },
    }),

  findByUsername: (username: string) =>
    User.findOne({
      where: { username },
    }),

  findByEmail: (email: string) =>
    User.findOne({
      where: { email },
    }),

  findAll: (query: UserQuery = {}, page = 1, pageSize = 10) => {
    const where: WhereOptions = {};

    if (query.role !== undefined) where.role = query.role;
    if (query.status !== undefined) where.status = query.status;
    if (query.keyword) {
      where[Op.or as any] = [
        { username: { [Op.like]: `%${query.keyword}%` } },
        { nickname: { [Op.like]: `%${query.keyword}%` } },
        { email: { [Op.like]: `%${query.keyword}%` } },
      ];
    }

    return User.findAndCountAll({
      where,
      attributes: { exclude: ["password"] },
      limit: pageSize,
      offset: (page - 1) * pageSize,
      order: [["createdAt", "DESC"]],
    });
  },

  create: (data: any) => User.create(data),

  update: (id: number | bigint, data: any) =>
    User.update(data, { where: { id } }),

  updateLoginInfo: (id: number | bigint, ip: string) =>
    User.update(
      { lastLoginAt: new Date(), lastLoginIp: ip },
      { where: { id } }
    ),

  deleteById: (id: number | bigint) =>
    User.destroy({ where: { id } }),
};

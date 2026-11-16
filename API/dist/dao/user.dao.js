import { createRequire as _createRequire } from "module";
const __require = _createRequire(import.meta.url);
import { Op } from "sequelize";
const db = __require("../models/index.cjs");
const { User } = db;
export const userDao = {
    findById: (id) => User.findByPk(id, {
        attributes: { exclude: ["password"] },
    }),
    findByUsername: (username) => User.findOne({
        where: { username },
    }),
    findByEmail: (email) => User.findOne({
        where: { email },
    }),
    findAll: (query = {}, page = 1, pageSize = 10) => {
        const where = {};
        if (query.role !== undefined)
            where.role = query.role;
        if (query.status !== undefined)
            where.status = query.status;
        if (query.keyword) {
            where[Op.or] = [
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
    create: (data) => User.create(data),
    update: (id, data) => User.update(data, { where: { id } }),
    updateLoginInfo: (id, ip) => User.update({ lastLoginAt: new Date(), lastLoginIp: ip }, { where: { id } }),
    deleteById: (id) => User.destroy({ where: { id } }),
};

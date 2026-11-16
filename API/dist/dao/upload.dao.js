import { Op } from "sequelize";
import db from "../models/index.cjs";
const { Upload, User } = db;
export const uploadDao = {
    findById: (id) => Upload.findByPk(id, {
        include: [{ model: User, as: "user", attributes: ["id", "username", "nickname"] }],
    }),
    findAll: (query = {}, page = 1, pageSize = 20) => {
        const where = {};
        if (query.module)
            where.module = query.module;
        if (query.userId)
            where.userId = query.userId;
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
    create: (data) => Upload.create(data),
    deleteById: (id) => Upload.destroy({ where: { id } }),
    deleteByIds: (ids) => Upload.destroy({ where: { id: { [Op.in]: ids } } }),
};

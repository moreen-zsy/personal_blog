import { Op } from "sequelize";
import db from "../models/index.cjs";
const { Link } = db;
export const linkDao = {
    findById: (id) => Link.findByPk(id),
    findAll: (query = {}) => {
        const where = {};
        if (query.status !== undefined)
            where.status = query.status;
        if (query.keyword) {
            where[Op.or] = [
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
    findEnabled: () => Link.findAll({
        where: { status: 1 },
        order: [
            ["sortOrder", "ASC"],
            ["createdAt", "DESC"],
        ],
    }),
    create: (data) => Link.create(data),
    update: (id, data) => Link.update(data, { where: { id } }),
    updateStatus: (id, status) => Link.update({ status }, { where: { id } }),
    deleteById: (id) => Link.destroy({ where: { id } }),
};

import { Op } from "sequelize";
import db from "../models/index.cjs";
const { Tag, Article } = db;
export const tagDao = {
    findById: (id) => Tag.findByPk(id),
    findBySlug: (slug) => Tag.findOne({ where: { slug } }),
    findByName: (name) => Tag.findOne({ where: { name } }),
    findAll: (query = {}, page = 1, pageSize = 50) => {
        const where = {};
        if (query.keyword) {
            where[Op.or] = [
                { name: { [Op.like]: `%${query.keyword}%` } },
                { slug: { [Op.like]: `%${query.keyword}%` } },
            ];
        }
        return Tag.findAndCountAll({
            where,
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [["articleCount", "DESC"], ["createdAt", "DESC"]],
        });
    },
    findAllForCloud: () => Tag.findAll({
        attributes: ["id", "name", "slug", "color", "articleCount"],
        order: [["articleCount", "DESC"]],
    }),
    create: (data) => Tag.create(data),
    update: (id, data) => Tag.update(data, { where: { id } }),
    incrementArticleCount: (id) => Tag.increment("articleCount", { where: { id } }),
    decrementArticleCount: (id) => Tag.decrement("articleCount", { where: { id } }),
    deleteById: (id) => Tag.destroy({ where: { id } }),
    bulkCreate: (data) => Tag.bulkCreate(data, { ignoreDuplicates: true }),
};

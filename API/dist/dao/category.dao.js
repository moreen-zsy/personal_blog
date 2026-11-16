import { Op } from "sequelize";
import db from "../models/index.cjs";
const { Category, Article } = db;
export const categoryDao = {
    findById: (id) => Category.findByPk(id, {
        include: [
            { model: Category, as: "children" },
        ],
    }),
    findBySlug: (slug) => Category.findOne({
        where: { slug },
        include: [
            { model: Category, as: "children" },
        ],
    }),
    findAll: (query = {}) => {
        const where = {};
        if (query.parentId !== undefined)
            where.parentId = query.parentId;
        if (query.keyword) {
            where[Op.or] = [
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
    findWithArticleCount: () => Category.findAll({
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
    create: (data) => Category.create(data),
    update: (id, data) => Category.update(data, { where: { id } }),
    updateArticleCount: (id, count) => Category.update({ articleCount: count }, { where: { id } }),
    deleteById: (id) => Category.destroy({ where: { id } }),
};

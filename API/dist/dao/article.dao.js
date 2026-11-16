import { Op } from "sequelize";
import db from "../models/index.cjs";
const { Article, User, Category, Tag, Comment } = db;
export const articleDao = {
    findById: (id, includeContent = false) => Article.findByPk(id, {
        attributes: includeContent
            ? undefined
            : { exclude: ["content", "htmlContent"] },
        include: [
            { model: User, as: "author", attributes: ["id", "username", "nickname", "avatar"] },
            { model: Category, as: "category", attributes: ["id", "name", "slug"] },
            { model: Tag, as: "tags", through: { attributes: [] } },
        ],
    }),
    findBySlug: (slug) => Article.findOne({
        where: { slug, status: 1 },
        include: [
            { model: User, as: "author", attributes: ["id", "username", "nickname", "avatar"] },
            { model: Category, as: "category", attributes: ["id", "name", "slug"] },
            { model: Tag, as: "tags", through: { attributes: [] } },
        ],
    }),
    findAll: (query = {}, page = 1, pageSize = 10) => {
        const where = {};
        if (query.status !== undefined)
            where.status = query.status;
        if (query.categoryId)
            where.categoryId = query.categoryId;
        if (query.authorId)
            where.authorId = query.authorId;
        if (query.isTop !== undefined)
            where.isTop = query.isTop;
        if (query.isRecommend !== undefined)
            where.isRecommend = query.isRecommend;
        if (query.keyword) {
            where[Op.or] = [
                { title: { [Op.like]: `%${query.keyword}%` } },
                { summary: { [Op.like]: `%${query.keyword}%` } },
            ];
        }
        return Article.findAndCountAll({
            where,
            attributes: { exclude: ["content", "htmlContent"] },
            include: [
                { model: User, as: "author", attributes: ["id", "username", "nickname", "avatar"] },
                { model: Category, as: "category", attributes: ["id", "name", "slug"] },
                { model: Tag, as: "tags", through: { attributes: [] } },
            ],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [
                ["isTop", "DESC"],
                ["publishedAt", "DESC"],
            ],
        });
    },
    findPublished: (page = 1, pageSize = 10) => Article.findAndCountAll({
        where: { status: 1 },
        attributes: { exclude: ["content", "htmlContent"] },
        include: [
            { model: User, as: "author", attributes: ["id", "username", "nickname", "avatar"] },
            { model: Category, as: "category", attributes: ["id", "name", "slug"] },
            { model: Tag, as: "tags", through: { attributes: [] } },
        ],
        limit: pageSize,
        offset: (page - 1) * pageSize,
        order: [
            ["isTop", "DESC"],
            ["publishedAt", "DESC"],
        ],
    }),
    findByTag: (tagId, page = 1, pageSize = 10) => Article.findAndCountAll({
        where: { status: 1 },
        attributes: { exclude: ["content", "htmlContent"] },
        include: [
            { model: User, as: "author", attributes: ["id", "username", "nickname", "avatar"] },
            { model: Category, as: "category", attributes: ["id", "name", "slug"] },
            {
                model: Tag,
                as: "tags",
                where: { id: tagId },
                through: { attributes: [] },
            },
        ],
        limit: pageSize,
        offset: (page - 1) * pageSize,
        order: [["publishedAt", "DESC"]],
    }),
    findArchive: () => Article.findAll({
        where: { status: 1 },
        attributes: ["id", "title", "slug", "publishedAt"],
        order: [["publishedAt", "DESC"]],
    }),
    create: (data) => Article.create(data),
    update: (id, data) => Article.update(data, { where: { id } }),
    incrementViewCount: (id) => Article.increment("viewCount", { where: { id } }),
    incrementLikeCount: (id) => Article.increment("likeCount", { where: { id } }),
    deleteById: (id) => Article.destroy({ where: { id } }),
    countByStatus: () => Article.findAll({
        attributes: ["status", [db.sequelize.fn("COUNT", "*"), "count"]],
        group: ["status"],
        raw: true,
    }),
};

import db from "../models/index.cjs";
const { Comment, User, Article } = db;
export const commentDao = {
    findById: (id) => Comment.findByPk(id, {
        include: [
            { model: User, as: "user", attributes: ["id", "username", "nickname", "avatar"] },
            { model: Article, as: "article", attributes: ["id", "title", "slug"] },
            { model: Comment, as: "replies", include: [{ model: User, as: "user", attributes: ["id", "username", "nickname", "avatar"] }] },
        ],
    }),
    findAll: (query = {}, page = 1, pageSize = 20) => {
        const where = {};
        if (query.articleId)
            where.articleId = query.articleId;
        if (query.userId)
            where.userId = query.userId;
        if (query.status !== undefined)
            where.status = query.status;
        if (query.parentId !== undefined)
            where.parentId = query.parentId;
        return Comment.findAndCountAll({
            where,
            include: [
                { model: User, as: "user", attributes: ["id", "username", "nickname", "avatar"] },
                { model: Article, as: "article", attributes: ["id", "title", "slug"] },
            ],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [["createdAt", "DESC"]],
        });
    },
    findByArticle: (articleId, status = 1, page = 1, pageSize = 20) => Comment.findAndCountAll({
        where: { articleId, status, parentId: null },
        include: [
            { model: User, as: "user", attributes: ["id", "username", "nickname", "avatar"] },
            {
                model: Comment,
                as: "replies",
                where: { status },
                required: false,
                include: [{ model: User, as: "user", attributes: ["id", "username", "nickname", "avatar"] }],
            },
        ],
        limit: pageSize,
        offset: (page - 1) * pageSize,
        order: [["createdAt", "DESC"]],
    }),
    findPending: (page = 1, pageSize = 20) => Comment.findAndCountAll({
        where: { status: 0 },
        include: [
            { model: User, as: "user", attributes: ["id", "username", "nickname", "avatar"] },
            { model: Article, as: "article", attributes: ["id", "title", "slug"] },
        ],
        limit: pageSize,
        offset: (page - 1) * pageSize,
        order: [["createdAt", "DESC"]],
    }),
    create: (data) => Comment.create(data),
    update: (id, data) => Comment.update(data, { where: { id } }),
    updateStatus: (id, status) => Comment.update({ status }, { where: { id } }),
    deleteById: (id) => Comment.destroy({ where: { id } }),
    deleteByArticle: (articleId) => Comment.destroy({ where: { articleId } }),
    countByStatus: () => Comment.findAll({
        attributes: ["status", [db.sequelize.fn("COUNT", "*"), "count"]],
        group: ["status"],
        raw: true,
    }),
};

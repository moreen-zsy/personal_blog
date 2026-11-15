import { Op, type WhereOptions } from "sequelize";
import db from "../models/index.cjs";

const { Article, User, Category, Tag, Comment } = db;

export interface ArticleQuery {
    status?: number;
    categoryId?: number | bigint;
    authorId?: number | bigint;
    tagId?: number | bigint;
    keyword?: string;
    isTop?: number;
    isRecommend?: number;
}

export interface PublishedArticleQuery {
    categoryId?: number | bigint;
    tagId?: number | bigint;
    keyword?: string;
    sort?: string;
}

const publishedOrder = (sort?: string): any => {
    switch (sort) {
        case "publishedAt:asc":
            return [["publishedAt", "ASC"]];
        case "viewCount:desc":
            return [["viewCount", "DESC"], ["publishedAt", "DESC"]];
        case "likeCount:desc":
            return [["likeCount", "DESC"], ["publishedAt", "DESC"]];
        case "favoriteCount:desc":
            return [["favoriteCount", "DESC"], ["publishedAt", "DESC"]];
        case "commentCount:desc":
            return [["commentCount", "DESC"], ["publishedAt", "DESC"]];
        default:
            return [["isTop", "DESC"], ["publishedAt", "DESC"]];
    }
};

export const articleDao = {
    /** 可以主动选择是否查询内容 */
    findById: (id: number | bigint, includeContent = false) =>
        Article.findByPk(id, {
            attributes: includeContent
                ? undefined
                : { exclude: ["content", "htmlContent"] },
            include: [
                {
                    model: User,
                    as: "author",
                    attributes: ["id", "username", "nickname", "avatar"],
                },
                {
                    model: Category,
                    as: "category",
                    attributes: ["id", "name", "slug"],
                },
                { model: Tag, as: "tags", through: { attributes: [] } },
            ],
        }),

    findBySlug: (slug: string) =>
        Article.findOne({
            where: { slug, status: 1 },
            include: [
                {
                    model: User,
                    as: "author",
                    attributes: ["id", "username", "nickname", "avatar"],
                },
                {
                    model: Category,
                    as: "category",
                    attributes: ["id", "name", "slug"],
                },
                { model: Tag, as: "tags", through: { attributes: [] } },
            ],
        }),

    findAll: (query: ArticleQuery = {}, page = 1, pageSize = 10) => {
        const where: WhereOptions = {};

        if (query.status !== undefined) where.status = query.status;
        if (query.categoryId) where.categoryId = query.categoryId;
        if (query.authorId) where.authorId = query.authorId;
        if (query.isTop !== undefined) where.isTop = query.isTop;
        if (query.isRecommend !== undefined)
            where.isRecommend = query.isRecommend;
        if (query.keyword) {
            where[Op.or as any] = [
                { title: { [Op.like]: `%${query.keyword}%` } },
                { summary: { [Op.like]: `%${query.keyword}%` } },
            ];
        }

        return Article.findAndCountAll({
            where,
            attributes: { exclude: ["content", "htmlContent"] },
            include: [
                {
                    model: User,
                    as: "author",
                    attributes: ["id", "username", "nickname", "avatar"],
                },
                {
                    model: Category,
                    as: "category",
                    attributes: ["id", "name", "slug"],
                },
                {
                    model: Tag,
                    as: "tags",
                    through: { attributes: [] },
                    ...(query.tagId
                        ? { where: { id: query.tagId }, required: true }
                        : {}),
                },
            ],
            // hasMany(tags) 会让 findAndCountAll 的 count 按 join 行数放大，
            // 必须始终 distinct，否则分页总数会虚高（10 篇显示 25）。
            distinct: true,
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [
                ["isTop", "DESC"],
                ["publishedAt", "DESC"],
            ],
        });
    },
    /**
     * 获取已发布文章信息（不包括内容）
     * - 从关联的User Category Tag 表中获取信息。
     */
    findPublished: (
        query: PublishedArticleQuery = {},
        page = 1,
        pageSize = 10
    ) => {
        const where: WhereOptions = { status: 1 };
        if (query.categoryId) where.categoryId = query.categoryId;
        if (query.keyword) {
            where[Op.or as any] = [
                { title: { [Op.like]: `%${query.keyword}%` } },
                { summary: { [Op.like]: `%${query.keyword}%` } },
            ];
        }

        return Article.findAndCountAll({
            where,
            attributes: { exclude: ["content", "htmlContent"] },
            include: [
                {
                    model: User,
                    as: "author",
                    attributes: ["id", "username", "nickname", "avatar"],
                },
                {
                    model: Category,
                    as: "category",
                    attributes: ["id", "name", "slug"],
                },
                {
                    model: Tag,
                    as: "tags",
                    through: { attributes: [] },
                    ...(query.tagId
                        ? { where: { id: query.tagId }, required: true }
                        : {}),
                },
            ],
            distinct: true,
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: publishedOrder(query.sort),
        });
    },

    findByTag: (tagId: number | bigint, page = 1, pageSize = 10) =>
        Article.findAndCountAll({
            where: { status: 1 },
            attributes: { exclude: ["content", "htmlContent"] },
            include: [
                {
                    model: User,
                    as: "author",
                    attributes: ["id", "username", "nickname", "avatar"],
                },
                {
                    model: Category,
                    as: "category",
                    attributes: ["id", "name", "slug"],
                },
                {
                    model: Tag,
                    as: "tags",
                    where: { id: tagId },
                    through: { attributes: [] },
                },
            ],
            distinct: true,
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [["publishedAt", "DESC"]],
        }),

    findArchive: () =>
        Article.findAll({
            where: { status: 1 },
            attributes: ["id", "title", "slug", "publishedAt"],
            order: [["publishedAt", "DESC"]],
        }),

    create: (data: any) => Article.create(data),

    update: (id: number | bigint, data: any) =>
        Article.update(data, { where: { id } }),

    incrementViewCount: (id: number | bigint) =>
        Article.increment("viewCount", { where: { id } }),

    incrementLikeCount: (id: number | bigint) =>
        Article.increment("likeCount", { where: { id } }),

    deleteById: (id: number | bigint) => Article.destroy({ where: { id } }),

    countByStatus: () =>
        Article.findAll({
            attributes: ["status", [db.sequelize.fn("COUNT", "*"), "count"]],
            group: ["status"],
            raw: true,
        }),

    // ==================== 全文检索（Meilisearch） ====================

    /** 查询单篇文章用于建立索引（含 content 与关联名称） */
    findByIdForIndex: (id: number | bigint) =>
        Article.findByPk(id, {
            where: { status: 1 },
            include: [
                {
                    model: User,
                    as: "author",
                    attributes: ["id", "username", "nickname", "avatar"],
                },
                {
                    model: Category,
                    as: "category",
                    attributes: ["id", "name", "slug"],
                },
                { model: Tag, as: "tags", through: { attributes: [] } },
                {
                    model: Comment,
                    as: "comments",
                    attributes: ["id", "status"],
                },
            ],
        }),

    /** 批量查询所有发布文章用于全量索引（分页游标） */
    findAllForIndex: (offset = 0, limit = 100) =>
        Article.findAll({
            where: { status: 1 },
            attributes: [
                "id",
                "title",
                "slug",
                "summary",
                "content",
                "coverImage",
                "categoryId",
                "authorId",
                "viewCount",
                "likeCount",
                "favoriteCount",
                "commentCount",
                "isTop",
                "isRecommend",
                "status",
                "publishedAt",
            ],
            include: [
                {
                    model: User,
                    as: "author",
                    attributes: ["id", "username", "nickname", "avatar"],
                },
                {
                    model: Category,
                    as: "category",
                    attributes: ["id", "name", "slug"],
                },
                { model: Tag, as: "tags", through: { attributes: [] } },
            ],
            offset,
            limit,
            order: [["id", "ASC"]],
        }),
};

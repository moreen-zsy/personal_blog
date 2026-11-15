import createHttpError from "http-errors";
import { makeSlug } from "../utils/slug.js";
import db from "../models/index.cjs";
import {
    articleDao,
    type PublishedArticleQuery,
} from "../dao/article.dao.js";
import { tagDao } from "../dao/tag.dao.js";
import { categoryDao } from "../dao/category.dao.js";
import { interactionDao } from "../dao/interaction.dao.js";
import { interactionService } from "./interaction.service.js";
import {
    syncArticleToIndex,
    removeArticleFromIndex,
} from "./search.service.js";
import logger from "../utils/logger.js";
import { renderMarkdown } from "../utils/markdown.js";
import { ROLE } from "../config/constants.js";

const { Category, Tag } = db;

export interface ArticleActor {
    id: number | bigint;
    role: number;
}

const canManage = (article: any, actor?: ArticleActor) =>
    Boolean(
        actor &&
            (String(article.authorId) === String(actor.id) ||
                actor.role === ROLE.ADMIN)
    );

const assertPublishedArticle = async (id: number | bigint) => {
    const article = await articleDao.findById(id);
    if (!article || article.status !== 1) {
        throw createHttpError(404, "文章不存在", {
            code: "ARTICLE_NOT_FOUND",
        });
    }
    return article;
};

export interface CreateArticleDto {
    title: string;
    content: string;
    summary?: string;
    coverImage?: string;
    categoryId?: number | bigint;
    tagIds?: (number | bigint)[];
    status?: number;
    isTop?: number;
    isRecommend?: number;
}

export interface UpdateArticleDto {
    title?: string;
    content?: string;
    summary?: string;
    coverImage?: string;
    categoryId?: number | bigint | null;
    tagIds?: (number | bigint)[];
    status?: number;
    isTop?: number;
    isRecommend?: number;
}

const toPlain = (row: any) =>
    typeof row?.toJSON === "function" ? row.toJSON() : { ...row };

/** 给文章列表/详情附加当前用户的点赞、收藏状态 */
const decorateArticles = async (
    rows: any[],
    userId?: number | bigint
) => {
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);
    const states = userId
        ? await interactionService.getStates(userId, "article", ids)
        : { liked: new Set<string>(), favorited: new Set<string>() };

    return rows.map((row) => {
        const data = toPlain(row);
        data.liked = states.liked.has(String(data.id));
        data.favorited = states.favorited.has(String(data.id));
        return data;
    });
};

/**
 * 重新计算分类/标签的已发布文章数。
 * 数据量小，用全量 COUNT 回写，避免增减法漂移。
 */
const refreshTaxonomyCounts = async () => {
    try {
        const [categoryRows] = await db.sequelize.query(
            `SELECT category_id AS categoryId, COUNT(*) AS cnt
             FROM articles
             WHERE status = 1 AND category_id IS NOT NULL
             GROUP BY category_id`
        );
        const [tagRows] = await db.sequelize.query(
            `SELECT at.tag_id AS tagId, COUNT(*) AS cnt
             FROM article_tags at
             JOIN articles a ON a.id = at.article_id
             WHERE a.status = 1
             GROUP BY at.tag_id`
        );

        await Category.update({ articleCount: 0 }, { where: {} });
        await Tag.update({ articleCount: 0 }, { where: {} });

        for (const row of categoryRows as any[]) {
            await categoryDao.updateArticleCount(row.categoryId, Number(row.cnt));
        }
        for (const row of tagRows as any[]) {
            await Tag.update(
                { articleCount: Number(row.cnt) },
                { where: { id: row.tagId } }
            );
        }
    } catch (err) {
        logger.error("分类/标签计数回写失败:", err);
    }
};

export const articleService = {
    getList: async (
        query: any = {},
        page = 1,
        pageSize = 10,
        userId?: number | bigint
    ) => {
        const result = await articleDao.findAll(query, page, pageSize);
        return {
            rows: await decorateArticles(result.rows as any[], userId),
            count: result.count,
        };
    },

    getPublishedList: async (
        query: PublishedArticleQuery = {},
        page = 1,
        pageSize = 10,
        userId?: number | bigint
    ) => {
        const result = await articleDao.findPublished(query, page, pageSize);
        return {
            rows: await decorateArticles(result.rows as any[], userId),
            count: result.count,
        };
    },

    getById: async (
        id: number | bigint,
        viewer?: number | bigint,
        viewerRole?: number
    ) => {
        const article = await articleDao.findById(id, true);
        if (!article) {
            throw createHttpError(404, "文章不存在", {
                code: "ARTICLE_NOT_FOUND",
            });
        }
        // 草稿 / 回收站只有作者本人与管理员可见
        if (
            article.status !== 1 &&
            !canManage(article, viewer ? { id: viewer, role: viewerRole ?? ROLE.USER } : undefined)
        ) {
            throw createHttpError(404, "文章不存在", {
                code: "ARTICLE_NOT_FOUND",
            });
        }
        const [data] = await decorateArticles([article as any], viewer);
        return data;
    },

    getBySlug: async (slug: string, userId?: number | bigint) => {
        const article = await articleDao.findBySlug(slug);
        if (!article) {
            throw createHttpError(404, "文章不存在", {
                code: "ARTICLE_NOT_FOUND",
            });
        }
        const [data] = await decorateArticles([article as any], userId);
        return data;
    },

    getByTag: async (tagId: number | bigint, page = 1, pageSize = 10) => {
        return articleDao.findByTag(tagId, page, pageSize);
    },

    getArchive: async () => {
        return articleDao.findArchive();
    },

    create: async (dto: CreateArticleDto, authorId: number | bigint) => {
        // 生成 slug
        let slug = makeSlug(dto.title, "article", 200);
        const existArticle = await articleDao.findBySlug(slug);
        if (existArticle) {
            slug = `${slug}-${Date.now()}`;
        }

        const article = await articleDao.create({
            ...dto,
            slug,
            htmlContent: renderMarkdown(dto.content).html,
            authorId,
            status: dto.status ?? 0,
            viewCount: 0,
            likeCount: 0,
            favoriteCount: 0,
            commentCount: 0,
            publishedAt: dto.status === 1 ? new Date() : null,
        });

        // 关联标签
        if (dto.tagIds && dto.tagIds.length > 0) {
            const tags = await tagDao.findAll();
            const tagIds = tags.rows.map((t: any) => t.id);
            const validTagIds = dto.tagIds.filter((id) => tagIds.includes(id));
            if (validTagIds.length > 0) {
                await (article as any).setTags(validTagIds);
            }
        }

        await refreshTaxonomyCounts();
        // 同步到全文索引（非发布状态时内部会删除索引文档）
        await syncArticleToIndex(article.id);
        return article;
    },

    update: async (
        id: number | bigint,
        dto: UpdateArticleDto,
        actor?: ArticleActor
    ) => {
        const article = await articleDao.findById(id, true);
        if (!article) {
            throw createHttpError(404, "文章不存在", {
                code: "ARTICLE_NOT_FOUND",
            });
        }
        if (actor && !canManage(article, actor)) {
            throw createHttpError(403, "无权操作该文章", {
                code: "ARTICLE_FORBIDDEN",
            });
        }

        const updateData: any = { ...dto };
        delete updateData.tagIds;
        if (dto.content !== undefined) {
            updateData.htmlContent = renderMarkdown(dto.content).html;
        }

        // 如果标题变了，更新 slug
        if (dto.title && dto.title !== article.title) {
            let slug = makeSlug(dto.title, "article", 200);
            const existArticle = await articleDao.findBySlug(slug);
            if (existArticle && existArticle.id !== id) {
                slug = `${slug}-${Date.now()}`;
            }
            updateData.slug = slug;
        }

        // 发布状态变更
        if (dto.status === 1 && article.status !== 1) {
            updateData.publishedAt = new Date();
        }

        await articleDao.update(id, updateData);

        // 更新标签关联
        if (dto.tagIds !== undefined) {
            const tags = await tagDao.findAll();
            const tagIds = tags.rows.map((t: any) => t.id);
            const validTagIds = dto.tagIds.filter((id) => tagIds.includes(id));
            await (article as any).setTags(validTagIds);
        }

        await refreshTaxonomyCounts();
        // 同步到全文索引（状态改为非发布时内部会删除索引文档）
        await syncArticleToIndex(id);
        return articleDao.findById(id, true);
    },

    delete: async (id: number | bigint, actor?: ArticleActor) => {
        const article = await articleDao.findById(id);
        if (!article) {
            throw createHttpError(404, "文章不存在", {
                code: "ARTICLE_NOT_FOUND",
            });
        }
        if (actor && !canManage(article, actor)) {
            throw createHttpError(403, "无权操作该文章", {
                code: "ARTICLE_FORBIDDEN",
            });
        }
        await articleDao.update(id, { status: 2 });
        await refreshTaxonomyCounts();
        // 移入回收站，从索引移除
        await removeArticleFromIndex(id);
    },

    restore: async (id: number | bigint, actor?: ArticleActor) => {
        const article = await articleDao.findById(id);
        if (!article) {
            throw createHttpError(404, "文章不存在", {
                code: "ARTICLE_NOT_FOUND",
            });
        }
        if (actor && !canManage(article, actor)) {
            throw createHttpError(403, "无权操作该文章", {
                code: "ARTICLE_FORBIDDEN",
            });
        }
        await articleDao.update(id, { status: 0 });
        await refreshTaxonomyCounts();
        // 恢复为草稿，从索引移除（未发布不应可搜索）
        await removeArticleFromIndex(id);
    },

    forceDelete: async (id: number | bigint) => {
        const article = await articleDao.findById(id);
        if (!article) {
            throw createHttpError(404, "文章不存在", {
                code: "ARTICLE_NOT_FOUND",
            });
        }
        await articleDao.deleteById(id);
        await interactionDao.removeByTarget("article", id);
        await refreshTaxonomyCounts();
        // 彻底删除，从索引移除
        await removeArticleFromIndex(id);
    },

    /** 点赞（登录用户，幂等） */
    like: async (id: number | bigint, userId: number | bigint) => {
        await assertPublishedArticle(id);
        return interactionService.add("article", id, "like", userId);
    },

    /** 取消点赞 */
    unlike: async (id: number | bigint, userId: number | bigint) =>
        interactionService.remove("article", id, "like", userId),

    /** 收藏 */
    favorite: async (id: number | bigint, userId: number | bigint) => {
        await assertPublishedArticle(id);
        return interactionService.add("article", id, "favorite", userId);
    },

    /** 取消收藏 */
    unfavorite: async (id: number | bigint, userId: number | bigint) =>
        interactionService.remove("article", id, "favorite", userId),

    /** 浏览计数（Redis 去重） */
    recordView: (id: number | bigint, visitor: string) =>
        interactionService.recordView("article", id, visitor),

    getStats: async () => {
        return articleDao.countByStatus();
    },
};

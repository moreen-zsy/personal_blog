import slugify from "slugify";
import { articleDao } from "../dao/article.dao.js";
import { tagDao } from "../dao/tag.dao.js";
import { categoryDao } from "../dao/category.dao.js";
import { AppError } from "../middlewares/error.js";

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
  categoryId?: number | bigint;
  tagIds?: (number | bigint)[];
  status?: number;
  isTop?: number;
  isRecommend?: number;
}

export const articleService = {
  getList: async (query: any = {}, page = 1, pageSize = 10) => {
    return articleDao.findAll(query, page, pageSize);
  },

  getPublishedList: async (page = 1, pageSize = 10) => {
    return articleDao.findPublished(page, pageSize);
  },

  getById: async (id: number | bigint) => {
    const article = await articleDao.findById(id, true);
    if (!article) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "文章不存在");
    }
    return article;
  },

  getBySlug: async (slug: string) => {
    const article = await articleDao.findBySlug(slug);
    if (!article) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "文章不存在");
    }
    // 增加浏览量
    await articleDao.incrementViewCount(article.id);
    return article;
  },

  getByTag: async (tagId: number | bigint, page = 1, pageSize = 10) => {
    return articleDao.findByTag(tagId, page, pageSize);
  },

  getArchive: async () => {
    return articleDao.findArchive();
  },

  create: async (dto: CreateArticleDto, authorId: number | bigint) => {
    // 生成 slug
    let slug = slugify(dto.title, { lower: true, strict: true, locale: "zh" });
    const existArticle = await articleDao.findBySlug(slug);
    if (existArticle) {
      slug = `${slug}-${Date.now()}`;
    }

    const article = await articleDao.create({
      ...dto,
      slug,
      authorId,
      status: dto.status ?? 0,
      viewCount: 0,
      likeCount: 0,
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

    return article;
  },

  update: async (id: number | bigint, dto: UpdateArticleDto) => {
    const article = await articleDao.findById(id, true);
    if (!article) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "文章不存在");
    }

    const updateData: any = { ...dto };
    delete updateData.tagIds;

    // 如果标题变了，更新 slug
    if (dto.title && dto.title !== article.title) {
      let slug = slugify(dto.title, { lower: true, strict: true, locale: "zh" });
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

    return articleDao.findById(id, true);
  },

  delete: async (id: number | bigint) => {
    const article = await articleDao.findById(id);
    if (!article) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "文章不存在");
    }
    await articleDao.update(id, { status: 2 });
  },

  restore: async (id: number | bigint) => {
    const article = await articleDao.findById(id);
    if (!article) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "文章不存在");
    }
    await articleDao.update(id, { status: 0 });
  },

  forceDelete: async (id: number | bigint) => {
    const article = await articleDao.findById(id);
    if (!article) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "文章不存在");
    }
    await articleDao.deleteById(id);
  },

  like: async (id: number | bigint) => {
    const article = await articleDao.findById(id);
    if (!article) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "文章不存在");
    }
    await articleDao.incrementLikeCount(id);
  },

  getStats: async () => {
    return articleDao.countByStatus();
  },
};

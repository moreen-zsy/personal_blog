import { commentDao } from "../dao/comment.dao.js";
import { articleDao } from "../dao/article.dao.js";
import { siteConfigDao } from "../dao/siteConfig.dao.js";
import { AppError } from "../middlewares/error.js";

export interface CreateCommentDto {
  articleId: number | bigint;
  content: string;
  parentId?: number | bigint;
  nickname?: string;
  email?: string;
  website?: string;
}

export interface UpdateCommentDto {
  content?: string;
  status?: number;
}

export const commentService = {
  getList: async (query: any = {}, page = 1, pageSize = 20) => {
    return commentDao.findAll(query, page, pageSize);
  },

  getByArticle: async (articleId: number | bigint, page = 1, pageSize = 20) => {
    return commentDao.findByArticle(articleId, 1, page, pageSize);
  },

  getPending: async (page = 1, pageSize = 20) => {
    return commentDao.findPending(page, pageSize);
  },

  create: async (dto: CreateCommentDto, userId?: number | bigint, ip?: string, userAgent?: string) => {
    // 检查文章是否存在
    const article = await articleDao.findById(dto.articleId);
    if (!article) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "文章不存在");
    }

    // 检查评论是否需要审核
    const auditConfig = await siteConfigDao.findByKey("comment_audit");
    const needAudit = auditConfig ? auditConfig.configValue === "true" : true;

    const comment = await commentDao.create({
      ...dto,
      userId: userId || null,
      ipAddress: ip || null,
      userAgent: userAgent || null,
      status: needAudit ? 0 : 1,
    });

    // 更新文章评论数
    await articleDao.update(dto.articleId, {
      commentCount: (article.commentCount || 0) + 1,
    });

    return comment;
  },

  reply: async (parentId: number | bigint, dto: CreateCommentDto, userId?: number | bigint, ip?: string, userAgent?: string) => {
    const parentComment = await commentDao.findById(parentId);
    if (!parentComment) {
      throw new AppError(404, "COMMENT_NOT_FOUND", "评论不存在");
    }

    return commentService.create(
      { ...dto, parentId },
      userId,
      ip,
      userAgent
    );
  },

  update: async (id: number | bigint, dto: UpdateCommentDto) => {
    const comment = await commentDao.findById(id);
    if (!comment) {
      throw new AppError(404, "COMMENT_NOT_FOUND", "评论不存在");
    }
    await commentDao.update(id, dto);
    return commentDao.findById(id);
  },

  approve: async (id: number | bigint) => {
    const comment = await commentDao.findById(id);
    if (!comment) {
      throw new AppError(404, "COMMENT_NOT_FOUND", "评论不存在");
    }
    await commentDao.updateStatus(id, 1);
  },

  reject: async (id: number | bigint) => {
    const comment = await commentDao.findById(id);
    if (!comment) {
      throw new AppError(404, "COMMENT_NOT_FOUND", "评论不存在");
    }
    await commentDao.updateStatus(id, 2);
  },

  delete: async (id: number | bigint) => {
    const comment = await commentDao.findById(id);
    if (!comment) {
      throw new AppError(404, "COMMENT_NOT_FOUND", "评论不存在");
    }

    // 更新文章评论数
    if (comment.articleId) {
      const article = await articleDao.findById(comment.articleId);
      if (article) {
        await articleDao.update(comment.articleId, {
          commentCount: Math.max(0, (article.commentCount || 0) - 1),
        });
      }
    }

    await commentDao.deleteById(id);
  },

  getStats: async () => {
    return commentDao.countByStatus();
  },
};

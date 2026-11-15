/**
 * 评论相关路由的 zod 校验 schema
 */
import { z } from "zod";

/** 路径参数：正整数 id */
export const commentIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "ID 必须是正整数")
    .transform((v) => BigInt(v)),
});

/** 按文章查询评论：articleId 路径参数 + 分页 */
export const commentByArticleParamSchema = z.object({
  articleId: z
    .string()
    .regex(/^\d+$/, "文章 ID 必须是正整数")
    .transform((v) => BigInt(v)),
});

/** 评论分页查询 */
export const commentPaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

/** 创建评论：body */
export const createCommentSchema = z.object({
  articleId: z.coerce.number().int().positive("文章 ID 必须为正整数"),
  content: z.string().min(1, "评论内容不能为空").max(1000, "评论内容过长"),
  parentId: z.coerce.number().int().positive().optional(),
  nickname: z.string().max(50, "昵称过长").optional().or(z.literal("")),
  email: z.string().email("邮箱格式不正确").optional().or(z.literal("")),
  website: z.string().url("网站地址不合法").optional().or(z.literal("")),
});

/** 回复评论：body（父评论在路径参数中） */
export const replyCommentSchema = z.object({
  content: z.string().min(1, "评论内容不能为空").max(1000, "评论内容过长"),
  nickname: z.string().max(50).optional().or(z.literal("")),
  email: z.string().email("邮箱格式不正确").optional().or(z.literal("")),
  website: z.string().url("网站地址不合法").optional().or(z.literal("")),
});

/** 更新评论：可写字段（供 tRPC 组合 id 使用） */
export const updateCommentFields = z.object({
  content: z.string().min(1).max(1000).optional(),
  status: z.number().int().min(0).max(2).optional(),
});

/** 更新评论：body */
export const updateCommentSchema = updateCommentFields.refine(
  (d) => Object.keys(d).length > 0,
  {
    message: "没有需要更新的字段",
  }
);

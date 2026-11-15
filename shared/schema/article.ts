/**
 * 文章相关路由的 zod 校验 schema
 */
import { z } from "zod";

/** 通用路径参数：正整数 id */
export const idParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "ID 必须是正整数")
    .transform((v) => BigInt(v)),
});

/** slug 路径参数 */
export const slugParamSchema = z.object({
  slug: z.string().min(1, "slug 不能为空").max(200),
});

/** 分页查询参数（列表 / 已发布 / 归档等共用） */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

/** 后台列表查询（含状态 / 分类等过滤） */
export const articleListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  status: z.coerce.number().int().min(0).max(2).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  authorId: z.coerce.number().int().positive().optional(),
  tagId: z.coerce.number().int().positive().optional(),
  isTop: z.coerce.number().int().min(0).max(1).optional(),
  isRecommend: z.coerce.number().int().min(0).max(1).optional(),
  keyword: z.string().max(100).optional(),
});

/** 创建文章：body */
export const createArticleSchema = z.object({
  title: z.string().min(1, "标题不能为空").max(200, "标题过长"),
  content: z.string().min(1, "内容不能为空"),
  summary: z.string().max(500, "摘要过长").optional().or(z.literal("")),
  coverImage: z.string().url("封面图地址不合法").optional().or(z.literal("")),
  categoryId: z.coerce.number().int().positive().optional(),
  tagIds: z.array(z.coerce.number().int().positive()).optional(),
  status: z.number().int().min(0).max(2).optional(),
  isTop: z.number().int().min(0).max(1).optional(),
  isRecommend: z.number().int().min(0).max(1).optional(),
});

/** 更新文章：可写字段（供 tRPC 组合 id 使用） */
export const updateArticleFields = z.object({
  title: z.string().min(1, "标题不能为空").max(200).optional(),
  content: z.string().min(1, "内容不能为空").optional(),
  summary: z.string().max(500).optional().or(z.literal("")),
  coverImage: z.string().url("封面图地址不合法").optional().or(z.literal("")),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
  tagIds: z.array(z.coerce.number().int().positive()).optional(),
  status: z.number().int().min(0).max(2).optional(),
  isTop: z.number().int().min(0).max(1).optional(),
  isRecommend: z.number().int().min(0).max(1).optional(),
});

/** 更新文章：body（全部可选） */
export const updateArticleSchema = updateArticleFields.refine(
  (d) => Object.keys(d).length > 0,
  {
    message: "没有需要更新的字段",
  }
);

/** 已发布文章列表排序白名单 */
export const articleSortSchema = z.enum([
  "publishedAt:desc",
  "publishedAt:asc",
  "viewCount:desc",
  "likeCount:desc",
  "favoriteCount:desc",
  "commentCount:desc",
]);

/** 已发布文章列表筛选（公开接口） */
export const publishedArticleQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  categoryId: z.coerce.number().int().positive().optional(),
  tagId: z.coerce.number().int().positive().optional(),
  keyword: z.string().max(100).optional(),
  sort: articleSortSchema.default("publishedAt:desc"),
});

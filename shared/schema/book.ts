/**
 * 书籍相关路由的 zod 校验 schema
 */
import { z } from "zod";

/** 正整数 id -> BigInt */
const bigintId = z
  .string()
  .regex(/^\d+$/, "ID 必须是正整数")
  .transform((v) => BigInt(v));

export const bookIdParamSchema = z.object({ id: bigintId });

export const bookChapterParamSchema = z.object({
  id: bigintId,
  chapterId: bigintId,
});

export const bookSlugParamSchema = z.object({
  slug: z.string().min(1, "slug 不能为空").max(200),
});

/** 阅读状态：数字或字符串都接受；空串视为未传 */
const readingStatusSchema = z.preprocess(
  (v) => (v === "" ? undefined : v),
  z.union([
    z.coerce.number().int().min(0).max(2),
    z.enum(["want", "reading", "done"]).transform((v) => ({ want: 0, reading: 1, done: 2 })[v]),
  ])
);

export const bookSortSchema = z.enum(["latest", "like", "favorite", "views"]);

export const bookListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: bookSortSchema.default("latest"),
  keyword: z.string().max(100).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  ownerId: z.coerce.number().int().positive().optional(),
});

/** 我的书籍 / 管理员书籍列表 */
export const bookManageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(15),
  sort: bookSortSchema.default("latest"),
  keyword: z.string().max(100).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  status: z.coerce.number().int().min(0).max(2).optional(),
});

export const shelfQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: bookSortSchema.default("latest"),
  readingStatus: readingStatusSchema.optional(),
});

/** 上传/创建书籍的基础信息（multipart 字段是字符串，统一 coerce） */
export const bookMetaSchema = z.object({
  title: z.string().trim().min(1, "书名不能为空").max(200, "书名过长"),
  author: z.string().trim().max(100, "作者名过长").optional().or(z.literal("")),
  summary: z.string().trim().max(500, "简介过长").optional().or(z.literal("")),
  coverColor: z.coerce.number().int().min(1).max(6).default(1),
  categoryId: z.coerce.number().int().positive().optional(),
  readingStatus: readingStatusSchema.optional(),
});

export const uploadBookSchema = bookMetaSchema;

/** 更新书籍元信息 */
export const updateBookFields = z.object({
  title: z.string().trim().min(1, "书名不能为空").max(200).optional(),
  author: z.string().trim().max(100).optional().or(z.literal("")),
  summary: z.string().trim().max(500).optional().or(z.literal("")),
  coverColor: z.coerce.number().int().min(1).max(6).optional(),
  coverImage: z.string().max(255).optional().or(z.literal("")),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
  status: z.number().int().min(0).max(2).optional(),
});

export const updateBookSchema = updateBookFields.refine(
  (d) => Object.keys(d).length > 0,
  { message: "没有需要更新的字段" }
);

/** 设置我的阅读状态/评分 */
export const setShelfSchema = z
  .object({
    readingStatus: readingStatusSchema.nullable().optional(),
    rating: z.coerce.number().min(0, "评分不能小于 0").max(10, "评分不能大于 10").nullable().optional(),
  })
  .refine((d) => d.readingStatus !== undefined || d.rating !== undefined, {
    message: "没有需要更新的字段",
  });

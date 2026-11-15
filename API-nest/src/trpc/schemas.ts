/**
 * tRPC 输入 schema
 *
 * 原则：
 *  - 领域 schema 全部来自 @blog/shared/schema（前后端唯一真源，避免两套校验规则漂移）；
 *  - 这里只做 tRPC 形态的组合（路径参数、分页、extend/refine），不重复声明字段规则；
 *  - id 统一接受 number（内部再转 BigInt），比 REST 的字符串路径参数更贴近 tRPC 习惯。
 */
import { z } from "zod";
import { updateArticleFields } from "@blog/shared/schema/article";
import { updateCategoryFields } from "@blog/shared/schema/category";
import { updateTagFields } from "@blog/shared/schema/tag";
import { updateCommentFields } from "@blog/shared/schema/comment";
import { updateLinkFields, updateLinkStatusSchema } from "@blog/shared/schema/link";
import { updateUserFields, updateUserStatusSchema, updateUserRoleSchema } from "@blog/shared/schema/user";
import { updateConfigSchema, upsertConfigSchema } from "@blog/shared/schema/siteConfig";

export const positiveInt = z.coerce
  .number({ message: "ID 必须是正整数" })
  .int("ID 必须是整数")
  .positive("ID 必须是正整数");

/** 通用：{ id } */
export const idInput = z.object({ id: positiveInt });

/** 通用：{ slug } */
export const slugInput = z.object({
  slug: z.string().min(1, "slug 不能为空").max(200),
});

/** 文章更新：{ id, ...可写字段 } */
export const articleUpdateInput = updateArticleFields
  .extend({ id: positiveInt })
  .refine((d) => Object.keys(d).length > 1, {
    message: "没有需要更新的字段",
  });

/** 分类列表筛选 */
export const categoryListInput = z
  .object({
    parentId: z.coerce.number().int().positive().nullable().optional(),
    keyword: z.string().max(100).optional(),
  })
  .optional();

/** 分类更新：{ id, ...可写字段 } */
export const categoryUpdateInput = updateCategoryFields
  .extend({ id: positiveInt })
  .refine((d) => Object.keys(d).length > 1, {
    message: "没有需要更新的字段",
  });

/** 标签列表 */
export const tagListInput = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
  keyword: z.string().max(100).optional(),
});

/** 标签更新：{ id, ...可写字段 } */
export const tagUpdateInput = updateTagFields.extend({ id: positiveInt }).refine((d) => Object.keys(d).length > 1, {
  message: "没有需要更新的字段",
});

/** 评论列表筛选 */
export const commentListInput = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  articleId: z.coerce.number().int().positive().optional(),
  userId: z.coerce.number().int().positive().optional(),
  status: z.coerce.number().int().min(0).max(2).optional(),
  parentId: z.coerce.number().int().positive().nullable().optional(),
});

/** 某篇文章的评论（含分页） */
export const commentByArticleInput = z.object({
  articleId: positiveInt,
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

/** 评论更新：{ id, ...可写字段 } */
export const commentUpdateInput = updateCommentFields
  .extend({ id: positiveInt })
  .refine((d) => Object.keys(d).length > 1, {
    message: "没有需要更新的字段",
  });

/** 友链列表筛选 */
export const linkListInput = z
  .object({
    status: z.coerce.number().int().min(0).max(1).optional(),
    keyword: z.string().max(100).optional(),
  })
  .optional();

/** 友链更新：{ id, ...可写字段 } */
export const linkUpdateInput = updateLinkFields.extend({ id: positiveInt }).refine((d) => Object.keys(d).length > 1, {
  message: "没有需要更新的字段",
});

/** 友链状态更新：{ id, status } */
export const linkStatusInput = idInput.extend(updateLinkStatusSchema.shape);

/** 用户（自己资料）更新：{ id, ...可写字段 } */
export const userUpdateInput = updateUserFields.extend({ id: positiveInt }).refine((d) => Object.keys(d).length > 1, {
  message: "没有需要更新的字段",
});

/** 用户状态更新：{ id, status } */
export const userStatusInput = idInput.extend(updateUserStatusSchema.shape);

/** 用户角色更新：{ id, role } */
export const userRoleInput = idInput.extend(updateUserRoleSchema.shape);

/** 站点配置更新：{ key, configValue, description? } */
export const configUpdateInput = z
  .object({
    key: z
      .string()
      .min(1, "配置 key 不能为空")
      .regex(/^[a-zA-Z0-9_]+$/, "配置 key 格式不合法")
      .max(100),
  })
  .extend(updateConfigSchema.shape);

/** 站点配置 upsert：{ key, value, description? } */
export const configUpsertInput = z
  .object({
    key: z
      .string()
      .min(1, "配置 key 不能为空")
      .regex(/^[a-zA-Z0-9_]+$/, "配置 key 格式不合法")
      .max(100),
  })
  .extend(upsertConfigSchema.shape);

/** 上传文件列表筛选 */
export const uploadListInput = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  module: z.string().max(50).optional(),
  userId: z.coerce.number().int().positive().optional(),
  keyword: z.string().max(100).optional(),
});

/** 上传记录创建（文件本体由上传流程写入磁盘，这里只登记元数据） */
export const uploadCreateInput = z.object({
  originalName: z.string().min(1).max(255),
  fileName: z.string().min(1).max(255),
  filePath: z.string().min(1),
  fileUrl: z.string().min(1),
  fileType: z.string().max(100).optional(),
  fileSize: z.coerce.number().int().min(0),
  extension: z.string().max(20).optional(),
  module: z.string().max(50).optional(),
  userId: z.coerce.number().int().positive().optional(),
});

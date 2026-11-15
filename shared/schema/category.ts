/**
 * 分类相关路由的 zod 校验 schema
 */
import { z } from "zod";

/** 路径参数：正整数 id */
export const categoryIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "ID 必须是正整数")
    .transform((v) => BigInt(v)),
});

/** slug 路径参数 */
export const categorySlugParamSchema = z.object({
  slug: z.string().min(1, "slug 不能为空").max(200),
});

/** 创建分类：body */
export const createCategorySchema = z.object({
  name: z.string().min(1, "分类名称不能为空").max(50, "名称过长"),
  description: z.string().max(200, "描述过长").optional().or(z.literal("")),
  icon: z.string().max(255).optional().or(z.literal("")),
  parentId: z.coerce.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

/** 更新分类：可写字段（供 tRPC 组合 id 使用） */
export const updateCategoryFields = z.object({
  name: z.string().min(1).max(50).optional(),
  description: z.string().max(200).optional(),
  icon: z.string().max(255).optional(),
  parentId: z.coerce.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

/** 更新分类：body（全部可选） */
export const updateCategorySchema = updateCategoryFields.refine(
  (d) => Object.keys(d).length > 0,
  {
    message: "没有需要更新的字段",
  }
);

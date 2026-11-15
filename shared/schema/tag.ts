/**
 * 标签相关路由的 zod 校验 schema
 */
import { z } from "zod";

/** 路径参数：正整数 id */
export const tagIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "ID 必须是正整数")
    .transform((v) => BigInt(v)),
});

/** slug 路径参数 */
export const tagSlugParamSchema = z.object({
  slug: z.string().min(1, "slug 不能为空").max(200),
});

/** 创建标签：body */
export const createTagSchema = z.object({
  name: z.string().min(1, "标签名称不能为空").max(50, "名称过长"),
  color: z.string().max(7, "颜色值不合法").optional().or(z.literal("")),
  categoryId: z.coerce
    .number({ error: "请选择所属分类" })
    .int("所属分类不合法")
    .positive("请选择所属分类"),
});

/** 更新标签：可写字段（供 tRPC 组合 id 使用） */
export const updateTagFields = z.object({
  name: z.string().min(1).max(50).optional(),
  color: z.string().max(7).optional(),
  categoryId: z
    .number({ error: "所属分类不合法" })
    .int("所属分类不合法")
    .positive("所属分类不合法")
    .nullable()
    .optional(),
});

/** 更新标签：body */
export const updateTagSchema = updateTagFields.refine(
  (d) => Object.keys(d).length > 0,
  {
    message: "没有需要更新的字段",
  }
);

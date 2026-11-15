/**
 * 书籍分类路由的 zod 校验 schema
 */
import { z } from "zod";

export const bookCategoryIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "ID 必须是正整数")
    .transform((v) => BigInt(v)),
});

export const createBookCategorySchema = z.object({
  name: z.string().trim().min(1, "分类名称不能为空").max(50, "名称过长"),
  description: z.string().trim().max(255, "描述过长").optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const updateBookCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(50).optional(),
    description: z.string().trim().max(255).optional().or(z.literal("")),
    sortOrder: z.coerce.number().int().min(0).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: "没有需要更新的字段" });

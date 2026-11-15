/**
 * 友链相关路由的 zod 校验 schema
 */
import { z } from "zod";

/** 路径参数：正整数 id */
export const linkIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "ID 必须是正整数")
    .transform((v) => BigInt(v)),
});

/** 创建友链：body */
export const createLinkSchema = z.object({
  name: z.string().min(1, "友链名称不能为空").max(50),
  url: z.string().url("友链地址不合法"),
  logo: z.string().url("Logo 地址不合法").optional().or(z.literal("")),
  description: z.string().max(200).optional().or(z.literal("")),
  sortOrder: z.number().int().min(0).optional(),
});

/** 更新友链：可写字段（供 tRPC 组合 id 使用） */
export const updateLinkFields = z.object({
  name: z.string().min(1).max(50).optional(),
  url: z.string().url("友链地址不合法").optional(),
  logo: z.string().url("Logo 地址不合法").optional().or(z.literal("")),
  description: z.string().max(200).optional(),
  sortOrder: z.number().int().min(0).optional(),
  status: z.number().int().min(0).max(1).optional(),
});

/** 更新友链：body */
export const updateLinkSchema = updateLinkFields.refine(
  (d) => Object.keys(d).length > 0,
  {
    message: "没有需要更新的字段",
  }
);

/** 更新友链状态：body */
export const updateLinkStatusSchema = z.object({
  status: z.number().int().min(0).max(1, "状态只能为 0 或 1"),
});

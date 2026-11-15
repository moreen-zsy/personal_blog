/**
 * 上传文件相关路由的 zod 校验 schema
 */
import { z } from "zod";

/** 路径参数：正整数 id */
export const uploadIdParamSchema = z.object({
    id: z
        .string()
        .regex(/^\d+$/, "ID 必须是正整数")
        .transform((v) => BigInt(v)),
});

/** 上传文件查询参数 */
export const uploadQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

/** 批量删除上传文件：body */
export const uploadBatchDeleteSchema = z.object({
    ids: z
        .array(z.coerce.number().int().positive())
        .min(1, "至少选择一个文件")
        .max(100, "单次最多删除 100 个文件"),
});

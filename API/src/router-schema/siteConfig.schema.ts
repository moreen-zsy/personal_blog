/**
 * 站点配置相关路由的 zod 校验 schema
 */
import { z } from "zod";

/** 配置 key 路径参数 */
export const configKeyParamSchema = z.object({
    key: z
        .string()
        .min(1, "配置 key 不能为空")
        .regex(/^[a-zA-Z0-9_]+$/, "配置 key 格式不合法")
        .max(100),
});

/** 更新配置：body */
export const updateConfigSchema = z.object({
    configValue: z.string().max(2000, "配置值过长"),
    description: z.string().max(500).optional().or(z.literal("")),
});

/** 新增配置（upsert）：body */
export const upsertConfigSchema = z.object({
    value: z.string().max(2000, "配置值过长"),
    description: z.string().max(500).optional().or(z.literal("")),
});

/** 批量更新配置：body 直接为 key-value 映射 */
export const batchUpdateConfigSchema = z
    .record(z.string().max(100), z.string().max(2000))
    .refine((obj) => Object.keys(obj).length > 0, {
        message: "配置对象不能为空",
    });

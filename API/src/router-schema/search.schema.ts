/**
 * 搜索相关路由的 zod 校验 schema
 */
import { z } from "zod";

/** 搜索参数：query */
export const searchQuerySchema = z.object({
    q: z
        .string()
        .min(1, "搜索关键词不能为空")
        .max(100, "关键词过长")
        .optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(10),
    categoryId: z.coerce.number().int().positive().optional(),
    recommend: z.coerce.number().int().min(0).max(1).optional(),
    sort: z
        .enum([
            "publishedAt:desc",
            "publishedAt:asc",
            "viewCount:desc",
            "likeCount:desc",
            "commentCount:desc",
        ])
        .optional(),
});

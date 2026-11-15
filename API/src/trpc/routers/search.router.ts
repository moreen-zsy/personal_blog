import { TRPCError } from "@trpc/server";
import { searchArticles } from "../../services/search.service.js";
import { searchQuerySchema } from "@blog/shared/schema/search";
import { publicProcedure, router } from "../trpc.js";

/** 排序枚举（searchQuerySchema 已做白名单约束） */
const SORT_MAP = {
    "publishedAt:desc": "publishedAt:desc",
    "publishedAt:asc": "publishedAt:asc",
    "viewCount:desc": "viewCount:desc",
    "likeCount:desc": "likeCount:desc",
    "commentCount:desc": "commentCount:desc",
} as const;

export const searchRouter = router({
    /** 综合文章全文搜索（基于 Meilisearch，公开） */
    articles: publicProcedure
        .input(searchQuerySchema)
        .query(({ input }) => {
            const q = (input.q ?? "").trim();
            if (!q) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "搜索关键词不能为空",
                });
            }

            // 构建过滤器（Meilisearch 过滤语法）
            const filters: string[] = ["status = 1"];
            if (input.categoryId) {
                filters.push(`categoryId = ${input.categoryId}`);
            }
            if (input.recommend === 1) {
                filters.push("isRecommend = 1");
            }

            const sortKey = input.sort
                ? SORT_MAP[input.sort]
                : "publishedAt:desc";

            return searchArticles(
                q,
                input.page,
                input.pageSize,
                filters.join(" AND "),
                sortKey ? [sortKey] : undefined
            );
        }),
});

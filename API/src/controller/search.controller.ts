import { Request, Response, NextFunction } from "express";
import { BaseController } from "./base.js";
import { searchArticles } from "../services/search.service.js";

class SearchController extends BaseController {
    /**
     * 综合文章全文搜索（公开）
     * GET /api/search?q=关键词&page=1&pageSize=10&categoryId=1&sort=publishedAt:desc
     */
    articles = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const q = String(req.query.q || "");
            const page = Math.max(1, Number(req.query.page) || 1);
            const pageSize = Math.min(
                50,
                Math.max(1, Number(req.query.pageSize) || 10)
            );

            if (!q.trim()) {
                return this.fail(res, 400, "搜索关键词不能为空");
            }

            // 构建过滤器（Meilisearch 过滤语法）
            const filters: string[] = ["status = 1"];
            if (req.query.categoryId) {
                filters.push(`categoryId = ${Number(req.query.categoryId)}`);
            }
            if (req.query.recommend === "1") {
                filters.push("isRecommend = 1");
            }

            // 排序字段白名单，防止任意 sort 注入
            const sortMap: Record<string, string> = {
                "publishedAt:desc": "publishedAt:desc",
                "publishedAt:asc": "publishedAt:asc",
                "viewCount:desc": "viewCount:desc",
                "likeCount:desc": "likeCount:desc",
                "commentCount:desc": "commentCount:desc",
            };
            const sortStr = req.query.sort
                ? sortMap[String(req.query.sort)]
                : "publishedAt:desc";
            const sort = sortStr ? [sortStr] : undefined;

            const result = await searchArticles(
                q.trim(),
                page,
                pageSize,
                filters.join(" AND "),
                sort
            );

            this.ok(res, result, "搜索成功");
        } catch (err) {
            next(err);
        }
    };
}

export const searchController = new SearchController();

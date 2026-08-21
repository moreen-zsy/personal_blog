/**
 * ### 搜索接口 (Search API)
 *
 * 对应后端路由: `/api/search`
 *
 * | # | 方法 | 路径     | 认证 | 描述               |
 * |---|------|----------|------|--------------------|
 * | 1 | GET  | `/search/`| ❌  | 全文搜索文章(Algolia) |
 *
 * > 基于 Algolia 实现全文搜索，支持关键词、分类、推荐过滤和多种排序。
 */
import { axiosInstance } from "../axios_instance";

// ======================== 类型定义 ========================

/** 搜索查询参数 */
export interface SearchQuery {
    /** 搜索关键词（≤100 字符） */
    q?: string;
    /** 页码，默认 1 */
    page?: number;
    /** 每页数量（1-50），默认 10 */
    pageSize?: number;
    /** 按分类 ID 过滤 */
    categoryId?: number;
    /** 仅显示推荐文章: `1`-推荐 / `0`-不推荐 */
    recommend?: number;
    /**
     * 排序方式，可选值:
     * - `publishedAt:desc` — 按发布时间倒序（默认）
     * - `publishedAt:asc` — 按发布时间正序
     * - `viewCount:desc` — 按浏览量倒序
     * - `likeCount:desc` — 按点赞数倒序
     * - `commentCount:desc` — 按评论数倒序
     */
    sort?: string;
}

// ======================== 查询接口 ========================

/**
 * 全文搜索文章
 *
 * - 路径: `GET /api/search/`
 * - 认证: 无需认证
 *
 * **功能说明:**
 * - 使用 Algolia 搜索引擎实现高性能全文检索
 * - 支持多条件组合过滤（关键词 + 分类 + 推荐）
 * - 支持 5 种排序方式
 * - 返回分页结果，包含命中高亮信息
 *
 * @param query - 搜索条件
 * @returns 搜索结果列表（含分页信息）
 */
export async function searchArticles(query: SearchQuery): Promise<any> {
    return axiosInstance.get("/api/search/", { params: query });
}

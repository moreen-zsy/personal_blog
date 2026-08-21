/**
 * ### 文章接口 (Article API)
 *
 * 对应后端路由: `/api/articles`
 *
 * | #  | 方法   | 路径                        | 认证 | 描述              |
 * |----|--------|-----------------------------|------|-------------------|
 * | 1  | GET    | `/articles/published`       | ❌   | 获取已发布文章列表 |
 * | 2  | GET    | `/articles/archive`         | ❌   | 获取归档数据       |
 * | 3  | GET    | `/articles/stats`           | ❌   | 获取文章统计       |
 * | 4  | GET    | `/articles/slug/:slug`      | ❌   | 通过 slug 获取详情 |
 * | 5  | GET    | `/articles/:id`             | ❌   | 通过 ID 获取详情   |
 * | 6  | GET    | `/articles/`                | ✅   | 文章列表(含草稿)   |
 * | 7  | POST   | `/articles/`                | ✅   | 创建文章           |
 * | 8  | PUT    | `/articles/:id`             | ✅   | 更新文章           |
 * | 9  | DELETE | `/articles/:id`             | ✅   | 删除文章(回收站)   |
 * | 10 | POST   | `/articles/:id/restore`     | ✅   | 恢复文章           |
 * | 11 | DELETE | `/articles/:id/force`       | ✅   | 彻底删除(管理员)   |
 * | 12 | POST   | `/articles/:id/like`        | ❌   | 点赞文章           |
 */
import { axiosInstance } from "../axios_instance";

// ======================== 类型定义 ========================

/** 发布文章查询参数 */
export interface PublishedArticleQuery {
    page?: number;
    pageSize?: number;
}

/** 后台文章列表查询参数 */
export interface ArticleListQuery {
    page?: number;
    pageSize?: number;
    status?: number;
    categoryId?: number;
    authorId?: number;
    tagId?: number;
    isTop?: number;
    isRecommend?: number;
    keyword?: string;
}

/** 创建文章请求体 */
export interface CreateArticlePayload {
    title: string;
    content: string;
    summary?: string;
    coverImage?: string;
    categoryId?: number;
    tagIds?: number[];
    status?: number;
    isTop?: number;
    isRecommend?: number;
}

/** 更新文章请求体 */
export interface UpdateArticlePayload {
    title?: string;
    content?: string;
    summary?: string;
    coverImage?: string;
    categoryId?: number | null;
    tagIds?: number[];
    status?: number;
    isTop?: number;
    isRecommend?: number;
}

/** 更新文章的 mutation 变量（id + data 组合） */
export interface UpdateArticleVariables {
    id: number | string;
    data: UpdateArticlePayload;
}

// ======================== 查询接口 ========================

/**
 * 获取已发布文章列表
 *
 * - 路径: `GET /api/articles/published`
 * - 认证: 无需认证
 * - 缓存: 后端 60s 缓存
 *
 * @param query - 分页参数 `{ page, pageSize }`
 * @returns 分页文章列表
 */
export async function fetchPublishedArticles(
    query?: PublishedArticleQuery
): Promise<any> {
    return axiosInstance.get("/api/articles/published", { params: query });
}

/**
 * 获取归档数据
 *
 * - 路径: `GET /api/articles/archive`
 * - 认证: 无需认证
 * - 缓存: 后端 60s 缓存
 *
 * @returns 按年月分组的归档数据
 */
export async function fetchArticleArchive(): Promise<any> {
    return axiosInstance.get("/api/articles/archive");
}

/**
 * 获取文章统计信息
 *
 * - 路径: `GET /api/articles/stats`
 * - 认证: 无需认证
 * - 缓存: 后端 60s 缓存
 *
 * @returns 文章总数、分类统计等统计数据
 */
export async function fetchArticleStats(): Promise<any> {
    return axiosInstance.get("/api/articles/stats");
}

/**
 * 通过 slug 获取文章详情
 *
 * - 路径: `GET /api/articles/slug/:slug`
 * - 认证: 无需认证
 * - 缓存: 后端 60s 缓存
 *
 * @param slug - 文章的 URL slug
 * @returns 文章详情
 */
export async function fetchArticleBySlug(slug: string): Promise<any> {
    return axiosInstance.get(`/api/articles/slug/${slug}`);
}

/**
 * 通过 ID 获取文章详情
 *
 * - 路径: `GET /api/articles/:id`
 * - 认证: 无需认证
 * - 缓存: 后端 60s 缓存
 *
 * @param id - 文章 ID
 * @returns 文章详情
 */
export async function fetchArticleById(id: number | string): Promise<any> {
    return axiosInstance.get(`/api/articles/${id}`);
}

/**
 * 获取文章列表（后台管理）
 *
 * - 路径: `GET /api/articles/`
 * - 认证: 需要认证
 * - 支持按状态、分类、作者、标签等条件筛选
 *
 * @param query - 筛选和分页参数
 * @returns 分页文章列表
 */
export async function fetchArticles(query?: ArticleListQuery): Promise<any> {
    return axiosInstance.get("/api/articles/", { params: query });
}

// ======================== 写入接口 ========================

/**
 * 创建文章
 *
 * - 路径: `POST /api/articles/`
 * - 认证: 需要认证
 *
 * @param data - 文章创建数据（标题、内容必填，其余可选）
 * @returns 新创建的文章
 */
export async function createArticle(data: CreateArticlePayload): Promise<any> {
    return axiosInstance.post("/api/articles/", data);
}

/**
 * 更新文章
 *
 * - 路径: `PUT /api/articles/:id`
 * - 认证: 需要认证
 *
 * @param id - 文章 ID
 * @param data - 要更新的字段（至少一个）
 * @returns 更新后的文章
 */
export async function updateArticle(
    id: number | string,
    data: UpdateArticlePayload
): Promise<any> {
    return axiosInstance.put(`/api/articles/${id}`, data);
}

/**
 * 删除文章（移至回收站）
 *
 * - 路径: `DELETE /api/articles/:id`
 * - 认证: 需要认证
 *
 * @param id - 文章 ID
 * @returns 操作结果
 */
export async function deleteArticle(id: number | string): Promise<any> {
    return axiosInstance.delete(`/api/articles/${id}`);
}

/**
 * 恢复已删除的文章
 *
 * - 路径: `POST /api/articles/:id/restore`
 * - 认证: 需要认证
 *
 * @param id - 文章 ID
 * @returns 恢复后的文章
 */
export async function restoreArticle(id: number | string): Promise<any> {
    return axiosInstance.post(`/api/articles/${id}/restore`);
}

/**
 * 彻底删除文章（不可恢复）
 *
 * - 路径: `DELETE /api/articles/:id/force`
 * - 认证: 需要认证 + 管理员权限
 *
 * @param id - 文章 ID
 * @returns 操作结果
 */
export async function forceDeleteArticle(id: number | string): Promise<any> {
    return axiosInstance.delete(`/api/articles/${id}/force`);
}

/**
 * 点赞文章
 *
 * - 路径: `POST /api/articles/:id/like`
 * - 认证: 无需认证
 *
 * @param id - 文章 ID
 * @returns 点赞后的统计数据
 */
export async function likeArticle(id: number | string): Promise<any> {
    return axiosInstance.post(`/api/articles/${id}/like`);
}

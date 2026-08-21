/**
 * ### 评论接口 (Comment API)
 *
 * 对应后端路由: `/api/comments`
 *
 * | #  | 方法   | 路径                       | 认证   | 描述           |
 * |----|--------|----------------------------|--------|----------------|
 * | 1  | GET    | `/comments/article/:articleId` | ❌  | 按文章获取评论 |
 * | 2  | GET    | `/comments/`               | ✅     | 评论列表(后台) |
 * | 3  | GET    | `/comments/pending`        | ✅ 管理 | 待审核评论     |
 * | 4  | GET    | `/comments/stats`          | ✅ 管理 | 评论统计       |
 * | 5  | POST   | `/comments/`               | ❌     | 创建评论       |
 * | 6  | POST   | `/comments/:id/reply`      | ❌     | 回复评论       |
 * | 7  | PUT    | `/comments/:id`            | ✅     | 更新评论       |
 * | 8  | PUT    | `/comments/:id/approve`    | ✅ 管理 | 审核通过       |
 * | 9  | PUT    | `/comments/:id/reject`     | ✅ 管理 | 审核拒绝       |
 * | 10 | DELETE | `/comments/:id`            | ✅     | 删除评论       |
 */
import { axiosInstance } from "../axios_instance";

// ======================== 类型定义 ========================

/** 评论查询参数 */
export interface CommentListQuery {
    page?: number;
    pageSize?: number;
}

/** 评论信息 */
export interface Comment {
    id: number;
    articleId: number;
    parentId?: number | null;
    content: string;
    nickname?: string;
    email?: string;
    website?: string;
    status: number;
    createdAt: string;
    updatedAt: string;
}

/** 创建评论请求体 */
export interface CreateCommentPayload {
    articleId: number;
    content: string;
    parentId?: number;
    nickname?: string;
    email?: string;
    website?: string;
}

/** 回复评论请求体 */
export interface ReplyCommentPayload {
    content: string;
    nickname?: string;
    email?: string;
    website?: string;
}

/** 更新评论请求体 */
export interface UpdateCommentPayload {
    content?: string;
    status?: number;
}

/** 回复评论的 mutation 变量（id + data 组合） */
export interface ReplyCommentVariables {
    id: number;
    data: ReplyCommentPayload;
}

/** 更新评论的 mutation 变量（id + data 组合） */
export interface UpdateCommentVariables {
    id: number;
    data: UpdateCommentPayload;
}

// ======================== 查询接口 ========================

/**
 * 按文章 ID 获取评论列表（含嵌套回复）
 *
 * - 路径: `GET /api/comments/article/:articleId`
 * - 认证: 无需认证
 * - 分页参数: `page`(默认1) / `pageSize`(1-50, 默认20)
 *
 * @param articleId - 文章 ID
 * @param query - 分页参数
 * @returns 评论列表（顶层评论包含 `children` 回复数组）
 */
export async function fetchCommentsByArticle(
    articleId: number,
    query?: CommentListQuery
): Promise<any> {
    return axiosInstance.get(`/api/comments/article/${articleId}`, {
        params: query,
    });
}

/**
 * 获取评论列表（后台管理）
 *
 * - 路径: `GET /api/comments/`
 * - 认证: 需要认证
 * - 分页参数: `page` / `pageSize`
 *
 * @param query - 分页参数
 * @returns 评论分页列表
 */
export async function fetchComments(query?: CommentListQuery): Promise<any> {
    return axiosInstance.get("/api/comments/", { params: query });
}

/**
 * 获取待审核评论列表
 *
 * - 路径: `GET /api/comments/pending`
 * - 认证: 需要认证 + 管理员权限
 *
 * @returns 状态为待审核的评论列表
 */
export async function fetchPendingComments(): Promise<any> {
    return axiosInstance.get("/api/comments/pending");
}

/**
 * 获取评论统计数据
 *
 * - 路径: `GET /api/comments/stats`
 * - 认证: 需要认证 + 管理员权限
 *
 * @returns 评论总数、待审核数等统计信息
 */
export async function fetchCommentStats(): Promise<any> {
    return axiosInstance.get("/api/comments/stats");
}

// ======================== 写入接口 ========================

/**
 * 创建评论
 *
 * - 路径: `POST /api/comments/`
 * - 认证: 无需认证
 * - `articleId` 和 `content` 为必填字段
 *
 * @param data - 评论内容（`articleId` + `content` 必填）
 * @returns 新创建的评论
 */
export async function createComment(data: CreateCommentPayload): Promise<any> {
    return axiosInstance.post("/api/comments/", data);
}

/**
 * 回复评论
 *
 * - 路径: `POST /api/comments/:id/reply`
 * - 认证: 无需认证
 *
 * @param id - 被回复的评论 ID
 * @param data - 回复内容（`content` 必填）
 * @returns 新创建的回复评论
 */
export async function replyComment(
    id: number,
    data: ReplyCommentPayload
): Promise<any> {
    return axiosInstance.post(`/api/comments/${id}/reply`, data);
}

/**
 * 更新评论
 *
 * - 路径: `PUT /api/comments/:id`
 * - 认证: 需要认证
 *
 * @param id - 评论 ID
 * @param data - 要更新的字段（`content` / `status`，至少一个）
 * @returns 更新后的评论
 */
export async function updateComment(
    id: number,
    data: UpdateCommentPayload
): Promise<any> {
    return axiosInstance.put(`/api/comments/${id}`, data);
}

/**
 * 审核通过评论
 *
 * - 路径: `PUT /api/comments/:id/approve`
 * - 认证: 需要认证 + 管理员权限
 *
 * @param id - 评论 ID
 * @returns 操作结果
 */
export async function approveComment(id: number): Promise<any> {
    return axiosInstance.put(`/api/comments/${id}/approve`);
}

/**
 * 审核拒绝评论
 *
 * - 路径: `PUT /api/comments/:id/reject`
 * - 认证: 需要认证 + 管理员权限
 *
 * @param id - 评论 ID
 * @returns 操作结果
 */
export async function rejectComment(id: number): Promise<any> {
    return axiosInstance.put(`/api/comments/${id}/reject`);
}

/**
 * 删除评论
 *
 * - 路径: `DELETE /api/comments/:id`
 * - 认证: 需要认证
 *
 * @param id - 评论 ID
 * @returns 操作结果
 */
export async function deleteComment(id: number): Promise<any> {
    return axiosInstance.delete(`/api/comments/${id}`);
}

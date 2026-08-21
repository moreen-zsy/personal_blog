/**
 * ### 友链接口 (Link API)
 *
 * 对应后端路由: `/api/links`
 *
 * | #  | 方法   | 路径               | 认证 | 描述           |
 * |----|--------|--------------------|------|----------------|
 * | 1  | GET    | `/links/enabled`   | ❌   | 已启用友链     |
 * | 2  | GET    | `/links/`          | ✅   | 友链列表(后台) |
 * | 3  | GET    | `/links/:id`       | ✅   | 友链详情       |
 * | 4  | POST   | `/links/`          | ✅   | 创建友链       |
 * | 5  | PUT    | `/links/:id`       | ✅   | 更新友链       |
 * | 6  | PUT    | `/links/:id/status`| ✅   | 更新友链状态   |
 * | 7  | DELETE | `/links/:id`       | ✅   | 删除友链       |
 */
import { axiosInstance } from "../axios_instance";

// ======================== 类型定义 ========================

/** 友链信息 */
export interface Link {
    id: number;
    name: string;
    url: string;
    logo?: string;
    description?: string;
    sortOrder: number;
    status: number;
    createdAt: string;
    updatedAt: string;
}

/** 创建友链请求体 */
export interface CreateLinkPayload {
    name: string;
    url: string;
    logo?: string;
    description?: string;
    sortOrder?: number;
}

/** 更新友链请求体 */
export type UpdateLinkPayload = Partial<CreateLinkPayload>;

/** 更新友链状态请求体 */
export interface UpdateLinkStatusPayload {
    status: number; // 0-禁用 | 1-启用
}

/** 更新友链的 mutation 变量（id + data 组合） */
export interface UpdateLinkVariables {
    id: number;
    data: UpdateLinkPayload;
}

/** 更新友链状态的 mutation 变量（id + data 组合） */
export interface UpdateLinkStatusVariables {
    id: number;
    data: UpdateLinkStatusPayload;
}

// ======================== 查询接口 ========================

/**
 * 获取已启用的友链列表
 *
 * - 路径: `GET /api/links/enabled`
 * - 认证: 无需认证
 * - 用于前台友链页面展示
 *
 * @returns 已启用（`status === 1`）的友链列表，按 `sortOrder` 排序
 */
export async function fetchEnabledLinks(): Promise<Link[]> {
    const res = await axiosInstance.get("/api/links/enabled");
    return res.data;
}

/**
 * 获取友链列表（后台管理）
 *
 * - 路径: `GET /api/links/`
 * - 认证: 需要认证
 *
 * @returns 所有友链列表（含禁用的）
 */
export async function fetchLinks(): Promise<Link[]> {
    const res = await axiosInstance.get("/api/links/");
    return res.data;
}

/**
 * 通过 ID 获取友链详情
 *
 * - 路径: `GET /api/links/:id`
 * - 认证: 需要认证
 *
 * @param id - 友链 ID
 * @returns 友链详情
 */
export async function fetchLinkById(id: number): Promise<Link> {
    const res = await axiosInstance.get(`/api/links/${id}`);
    return res.data;
}

// ======================== 写入接口 ========================

/**
 * 创建友链
 *
 * - 路径: `POST /api/links/`
 * - 认证: 需要认证
 *
 * @param data - 友链数据（`name` 和 `url` 必填）
 * @returns 新创建的友链
 */
export async function createLink(data: CreateLinkPayload): Promise<Link> {
    const res = await axiosInstance.post("/api/links/", data);
    return res.data;
}

/**
 * 更新友链
 *
 * - 路径: `PUT /api/links/:id`
 * - 认证: 需要认证
 *
 * @param id - 友链 ID
 * @param data - 要更新的字段（至少一个）
 * @returns 更新后的友链
 */
export async function updateLink(
    id: number,
    data: UpdateLinkPayload
): Promise<Link> {
    const res = await axiosInstance.put(`/api/links/${id}`, data);
    return res.data;
}

/**
 * 更新友链状态（启用 / 禁用）
 *
 * - 路径: `PUT /api/links/:id/status`
 * - 认证: 需要认证
 *
 * @param id - 友链 ID
 * @param data - `{ status: 0 | 1 }`
 * @returns 操作结果
 */
export async function updateLinkStatus(
    id: number,
    data: UpdateLinkStatusPayload
): Promise<any> {
    return axiosInstance.put(`/api/links/${id}/status`, data);
}

/**
 * 删除友链
 *
 * - 路径: `DELETE /api/links/:id`
 * - 认证: 需要认证
 *
 * @param id - 友链 ID
 * @returns 操作结果
 */
export async function deleteLink(id: number): Promise<any> {
    return axiosInstance.delete(`/api/links/${id}`);
}

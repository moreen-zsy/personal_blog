/**
 * ### 站点配置接口 (Site Config API)
 *
 * 对应后端路由: `/api/configs`
 *
 * | #  | 方法   | 路径                     | 认证 | 描述           |
 * |----|--------|--------------------------|------|----------------|
 * | 1  | GET    | `/configs/site-info`     | ❌   | 站点信息(公开) |
 * | 2  | GET    | `/configs/page-size`     | ❌   | 分页大小(公开) |
 * | 3  | GET    | `/configs/`              | ✅   | 所有配置       |
 * | 4  | GET    | `/configs/:key`          | ✅   | 按 key 获取    |
 * | 5  | PUT    | `/configs/:key`          | ✅   | 更新配置       |
 * | 6  | PUT    | `/configs/:key/upsert`   | ✅   | 新增/更新配置  |
 * | 7  | POST   | `/configs/batch`         | ✅   | 批量更新配置   |
 */
import { axiosInstance } from "../axios_instance";

// ======================== 类型定义 ========================

/** 站点信息（公开） */
export interface SiteInfo {
    siteName?: string;
    siteDescription?: string;
    siteLogo?: string;
    [key: string]: unknown;
}

/** 分页默认大小（公开） */
export interface PageSizeConfig {
    articlePageSize?: number;
    commentPageSize?: number;
    [key: string]: number | undefined;
}

/** 站点配置项 */
export interface ConfigItem {
    configKey: string;
    configValue: string;
    description?: string;
    createdAt?: string;
    updatedAt?: string;
}

/** 更新配置请求体 */
export interface UpdateConfigPayload {
    configValue: string;
    description?: string;
}

/** Upsert 配置请求体 */
export interface UpsertConfigPayload {
    value: string;
    description?: string;
}

/** 更新配置的 mutation 变量（key + data 组合） */
export interface UpdateConfigVariables {
    key: string;
    data: UpdateConfigPayload;
}

/** Upsert 配置的 mutation 变量（key + data 组合） */
export interface UpsertConfigVariables {
    key: string;
    data: UpsertConfigPayload;
}

// ======================== 查询接口 ========================

/**
 * 获取站点信息（公开）
 *
 * - 路径: `GET /api/configs/site-info`
 * - 认证: 无需认证
 *
 * @returns 站点基本信息（名称、描述、Logo 等）
 */
export async function fetchSiteInfo(): Promise<SiteInfo> {
    const res = await axiosInstance.get("/api/configs/site-info");
    return res.data;
}

/**
 * 获取分页默认大小配置
 *
 * - 路径: `GET /api/configs/page-size`
 * - 认证: 无需认证
 *
 * @returns 各模块的默认分页大小
 */
export async function fetchPageSize(): Promise<PageSizeConfig> {
    const res = await axiosInstance.get("/api/configs/page-size");
    return res.data;
}

/**
 * 获取所有配置项
 *
 * - 路径: `GET /api/configs/`
 * - 认证: 需要认证
 *
 * @returns 所有配置项的 key-value 列表
 */
export async function fetchAllConfigs(): Promise<ConfigItem[]> {
    const res = await axiosInstance.get("/api/configs/");
    return res.data;
}

/**
 * 按 key 获取配置项
 *
 * - 路径: `GET /api/configs/:key`
 * - 认证: 需要认证
 *
 * @param key - 配置项的 key（字母/数字/下划线，1-100 字符）
 * @returns 配置项详情
 */
export async function fetchConfigByKey(key: string): Promise<ConfigItem> {
    const res = await axiosInstance.get(`/api/configs/${key}`);
    return res.data;
}

// ======================== 写入接口 ========================

/**
 * 更新配置项
 *
 * - 路径: `PUT /api/configs/:key`
 * - 认证: 需要认证
 *
 * @param key - 配置项的 key
 * @param data - 新的配置值（`configValue` 必填）
 * @returns 更新后的配置项
 */
export async function updateConfig(
    key: string,
    data: UpdateConfigPayload
): Promise<ConfigItem> {
    const res = await axiosInstance.put(`/api/configs/${key}`, data);
    return res.data;
}

/**
 * 新增或更新配置项（upsert）
 *
 * - 路径: `PUT /api/configs/:key/upsert`
 * - 认证: 需要认证
 * - 如果 key 不存在则创建，存在则更新
 *
 * @param key - 配置项的 key
 * @param data - 配置值（`value` 必填）
 * @returns 配置项
 */
export async function upsertConfig(
    key: string,
    data: UpsertConfigPayload
): Promise<ConfigItem> {
    const res = await axiosInstance.put(`/api/configs/${key}/upsert`, data);
    return res.data;
}

/**
 * 批量更新配置项
 *
 * - 路径: `POST /api/configs/batch`
 * - 认证: 需要认证
 * - 请求体为 `key-value` 映射，至少一个条目
 *
 * @param configs - `{ key1: value1, key2: value2, ... }` 的键值对
 * @returns 操作结果
 */
export async function batchUpdateConfigs(
    configs: Record<string, string>
): Promise<any> {
    return axiosInstance.post("/api/configs/batch", configs);
}

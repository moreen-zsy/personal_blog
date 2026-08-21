/**
 * ### 文件上传接口 (Upload API)
 *
 * 对应后端路由: `/api/uploads`
 *
 * | #  | 方法   | 路径                  | 认证 | 描述         |
 * |----|--------|-----------------------|------|--------------|
 * | 1  | GET    | `/uploads/`           | ✅   | 文件列表     |
 * | 2  | GET    | `/uploads/:id`        | ✅   | 文件详情     |
 * | 3  | POST   | `/uploads/`           | ✅   | 上传文件     |
 * | 4  | POST   | `/uploads/batch-delete`| ✅  | 批量删除文件 |
 * | 5  | DELETE | `/uploads/:id`        | ✅   | 删除单个文件 |
 */
import { axiosInstance } from "../axios_instance";

// ======================== 类型定义 ========================

/** 文件列表查询参数 */
export interface UploadListQuery {
    page?: number;
    pageSize?: number;
}

/** 上传文件信息 */
export interface UploadFile {
    id: number;
    filename: string;
    originalName: string;
    mimeType: string;
    size: number;
    url: string;
    createdAt: string;
    updatedAt: string;
}

/** 批量删除请求体 */
export interface BatchDeletePayload {
    ids: number[]; // 1-100 个文件 ID
}

// ======================== 查询接口 ========================

/**
 * 获取已上传文件列表
 *
 * - 路径: `GET /api/uploads/`
 * - 认证: 需要认证
 * - 分页参数: `page`(默认1) / `pageSize`(1-100, 默认20)
 *
 * @param query - 分页参数
 * @returns 文件分页列表
 */
export async function fetchUploads(query?: UploadListQuery): Promise<any> {
    return axiosInstance.get("/api/uploads/", { params: query });
}

/**
 * 通过 ID 获取文件详情
 *
 * - 路径: `GET /api/uploads/:id`
 * - 认证: 需要认证
 *
 * @param id - 文件 ID
 * @returns 文件详细信息
 */
export async function fetchUploadById(id: number): Promise<UploadFile> {
    const res = await axiosInstance.get(`/api/uploads/${id}`);
    return res.data;
}

// ======================== 写入接口 ========================

/**
 * 上传文件
 *
 * - 路径: `POST /api/uploads/`
 * - 认证: 需要认证
 * - 请求类型: `multipart/form-data`
 *
 * @param formData - 包含文件的 FormData 对象
 * @returns 上传后的文件信息（含 URL）
 *
 * @example
 * ```ts
 * const formData = new FormData();
 * formData.append("file", fileObject);
 * const result = await uploadFile(formData);
 * ```
 */
export async function uploadFile(formData: FormData): Promise<UploadFile> {
    const res = await axiosInstance.post("/api/uploads/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
}

/**
 * 批量删除文件
 *
 * - 路径: `POST /api/uploads/batch-delete`
 * - 认证: 需要认证
 * - 支持 1-100 个文件 ID
 *
 * @param data - `{ ids: [1, 2, 3] }`
 * @returns 操作结果
 */
export async function batchDeleteUploads(
    data: BatchDeletePayload
): Promise<any> {
    return axiosInstance.post("/api/uploads/batch-delete", data);
}

/**
 * 删除单个文件
 *
 * - 路径: `DELETE /api/uploads/:id`
 * - 认证: 需要认证
 *
 * @param id - 文件 ID
 * @returns 操作结果
 */
export async function deleteUpload(id: number): Promise<any> {
    return axiosInstance.delete(`/api/uploads/${id}`);
}

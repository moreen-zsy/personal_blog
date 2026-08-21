/**
 * ### 文件上传相关 Composables
 *
 * 基于 `@tanstack/vue-query` 封装的文件上传数据请求。
 *
 * | #  | 函数                 | 类型     | 说明           |
 * |----|----------------------|----------|----------------|
 * | 1  | `useUploads`         | query    | 文件列表       |
 * | 2  | `useUploadById`      | query    | 文件详情       |
 * | 3  | `useUploadFile`      | mutation | 上传文件       |
 * | 4  | `useBatchDeleteUploads`| mutation | 批量删除文件  |
 * | 5  | `useDeleteUpload`    | mutation | 删除单个文件   |
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import { computed, unref, type MaybeRef } from "vue";
import {
    fetchUploads,
    fetchUploadById,
    uploadFile,
    batchDeleteUploads,
    deleteUpload,
    type UploadListQuery,
    type BatchDeletePayload,
} from "../../api/axiosAPI/upload";

// ======================== Query Composables ========================

/**
 * 获取已上传文件列表
 *
 * - 需要认证
 * - 适用于后台文件管理页面
 *
 * @param query - 分页参数 `{ page, pageSize }`
 */
export function useUploads(query?: MaybeRef<UploadListQuery>) {
    return useQuery({
        queryKey: computed(() => ["uploads", "list", query]),
        queryFn: () => fetchUploads(unref(query)),
    });
}

/**
 * 通过 ID 获取文件详情
 *
 * - 需要认证
 *
 * @param id - 文件 ID
 */
export function useUploadById(id: MaybeRef<number>) {
    return useQuery({
        queryKey: computed(() => ["uploads", "detail", id]),
        queryFn: () => fetchUploadById(unref(id)),
        enabled: computed(() => !!unref(id)),
    });
}

// ======================== Mutation Composables ========================

/**
 * 上传文件
 *
 * - 需要认证
 * - 请求类型为 `multipart/form-data`
 * - 成功后自动刷新文件列表缓存
 *
 * @example
 * ```ts
 * const { mutate, data } = useUploadFile();
 * const formData = new FormData();
 * formData.append("file", fileObject);
 * mutate(formData);
 * // 上传成功后 data.value.url 即为文件访问地址
 * ```
 */
export function useUploadFile() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (formData: FormData) => uploadFile(formData),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["uploads"] });
        },
    });
}

/**
 * 批量删除文件
 *
 * - 需要认证
 * - 支持 1-100 个文件 ID
 * - 成功后刷新文件列表缓存
 *
 * @example
 * ```ts
 * const { mutate } = useBatchDeleteUploads();
 * mutate({ ids: [1, 2, 3] });
 * ```
 */
export function useBatchDeleteUploads() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: BatchDeletePayload) => batchDeleteUploads(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["uploads"] });
        },
    });
}

/**
 * 删除单个文件
 *
 * - 需要认证
 * - ⚠️ 此操作不可恢复
 * - 成功后刷新文件列表缓存
 */
export function useDeleteUpload() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => deleteUpload(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["uploads"] });
        },
    });
}

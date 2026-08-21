/**
 * ### 友链相关 Composables
 *
 * 基于 `@tanstack/vue-query` 封装的友链数据请求。
 *
 * | #  | 函数                  | 类型     | 说明             |
 * |----|-----------------------|----------|------------------|
 * | 1  | `useEnabledLinks`     | query    | 已启用友链(前台) |
 * | 2  | `useLinks`            | query    | 友链列表(后台)   |
 * | 3  | `useLinkById`         | query    | 友链详情         |
 * | 4  | `useCreateLink`       | mutation | 创建友链         |
 * | 5  | `useUpdateLink`       | mutation | 更新友链         |
 * | 6  | `useUpdateLinkStatus` | mutation | 更新友链状态     |
 * | 7  | `useDeleteLink`       | mutation | 删除友链         |
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import { computed, unref, type MaybeRef } from "vue";
import {
    fetchEnabledLinks,
    fetchLinks,
    fetchLinkById,
    createLink,
    updateLink,
    updateLinkStatus,
    deleteLink,
    type CreateLinkPayload,
    type UpdateLinkVariables,
    type UpdateLinkStatusVariables,
} from "../../api/axiosAPI/link";

// ======================== Query Composables ========================

/**
 * 获取已启用的友链列表
 *
 * - 无需认证，前台友链页面使用
 * - 返回 `status === 1` 的友链，按 `sortOrder` 排序
 */
export function useEnabledLinks() {
    return useQuery({
        queryKey: ["links", "enabled"],
        queryFn: () => fetchEnabledLinks(),
    });
}

/**
 * 获取友链列表（后台管理）
 *
 * - 需要认证
 * - 返回所有友链（含禁用的）
 */
export function useLinks() {
    return useQuery({
        queryKey: ["links"],
        queryFn: () => fetchLinks(),
    });
}

/**
 * 通过 ID 获取友链详情
 *
 * @param id - 友链 ID
 */
export function useLinkById(id: MaybeRef<number>) {
    return useQuery({
        queryKey: computed(() => ["links", "detail", id]),
        queryFn: () => fetchLinkById(unref(id)),
        enabled: computed(() => !!unref(id)),
    });
}

// ======================== Mutation Composables ========================

/**
 * 创建友链
 *
 * - 成功后刷新友链列表和启用列表缓存
 *
 * @example
 * ```ts
 * const { mutate } = useCreateLink();
 * mutate({ name: "我的博客", url: "https://example.com" });
 * ```
 */
export function useCreateLink() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CreateLinkPayload) => createLink(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["links"] });
        },
    });
}

/**
 * 更新友链
 *
 * - 成功后刷新友链列表缓存
 */
export function useUpdateLink() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: UpdateLinkVariables) => updateLink(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["links"] });
        },
    });
}

/**
 * 更新友链启用/禁用状态
 *
 * - `status: 1` 启用，`status: 0` 禁用
 * - 成功后同时刷新列表和启用列表缓存
 */
export function useUpdateLinkStatus() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: UpdateLinkStatusVariables) =>
            updateLinkStatus(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["links"] });
        },
    });
}

/**
 * 删除友链
 *
 * - ⚠️ 此操作不可恢复
 * - 成功后刷新所有友链相关缓存
 */
export function useDeleteLink() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => deleteLink(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["links"] });
        },
    });
}

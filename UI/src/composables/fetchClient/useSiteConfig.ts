/**
 * ### 站点配置相关 Composables
 *
 * 基于 `@tanstack/vue-query` 封装的站点配置数据请求。
 *
 * | #  | 函数                  | 类型     | 说明               |
 * |----|-----------------------|----------|--------------------|
 * | 1  | `useSiteInfo`         | query    | 站点信息(公开)     |
 * | 2  | `usePageSize`         | query    | 分页大小(公开)     |
 * | 3  | `useAllConfigs`       | query    | 所有配置(后台)     |
 * | 4  | `useConfigByKey`      | query    | 按 key 获取配置    |
 * | 5  | `useUpdateConfig`     | mutation | 更新配置           |
 * | 6  | `useUpsertConfig`     | mutation | 新增/更新配置      |
 * | 7  | `useBatchUpdateConfigs`| mutation | 批量更新配置       |
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import { computed, unref, type MaybeRef } from "vue";
import {
    fetchSiteInfo,
    fetchPageSize,
    fetchAllConfigs,
    fetchConfigByKey,
    updateConfig,
    upsertConfig,
    batchUpdateConfigs,
    type UpdateConfigVariables,
    type UpsertConfigVariables,
} from "../../api/axiosAPI/siteConfig";

// ======================== Query Composables ========================

/**
 * 获取站点信息（公开）
 *
 * - 无需认证
 * - 返回站点名称、描述、Logo 等基本信息
 * - `staleTime` 设为 10 分钟，配置变更不频繁
 */
export function useSiteInfo() {
    return useQuery({
        queryKey: ["configs", "site-info"],
        queryFn: () => fetchSiteInfo(),
        staleTime: 10 * 60 * 1000,
    });
}

/**
 * 获取分页默认大小配置
 *
 * - 无需认证
 * - 返回各模块的默认分页大小（文章、评论等）
 */
export function usePageSize() {
    return useQuery({
        queryKey: ["configs", "page-size"],
        queryFn: () => fetchPageSize(),
        staleTime: 10 * 60 * 1000,
    });
}

/**
 * 获取所有配置项
 *
 * - 需要认证
 * - 适用于后台配置管理页面
 */
export function useAllConfigs() {
    return useQuery({
        queryKey: ["configs"],
        queryFn: () => fetchAllConfigs(),
    });
}

/**
 * 按 key 获取配置项
 *
 * - 需要认证
 *
 * @param key - 配置项的 key（字母/数字/下划线，1-100 字符）
 */
export function useConfigByKey(key: MaybeRef<string>) {
    return useQuery({
        queryKey: computed(() => ["configs", "key", key]),
        queryFn: () => fetchConfigByKey(unref(key)),
        enabled: computed(() => !!unref(key)),
    });
}

// ======================== Mutation Composables ========================

/**
 * 更新配置项
 *
 * - 需要认证
 * - 成功后刷新所有配置相关缓存
 *
 * @example
 * ```ts
 * const { mutate } = useUpdateConfig();
 * mutate({ key: "site_name", data: { configValue: "新站名" } });
 * ```
 */
export function useUpdateConfig() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ key, data }: UpdateConfigVariables) =>
            updateConfig(key, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["configs"] });
        },
    });
}

/**
 * 新增或更新配置项（upsert）
 *
 * - 需要认证
 * - key 不存在则创建，存在则更新
 * - 成功后刷新所有配置相关缓存
 */
export function useUpsertConfig() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ key, data }: UpsertConfigVariables) =>
            upsertConfig(key, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["configs"] });
        },
    });
}

/**
 * 批量更新配置项
 *
 * - 需要认证
 * - 传入 `key-value` 映射，一次性更新多个配置
 * - 成功后刷新所有配置相关缓存
 *
 * @example
 * ```ts
 * const { mutate } = useBatchUpdateConfigs();
 * mutate({ site_name: "新站名", site_description: "新简介" });
 * ```
 */
export function useBatchUpdateConfigs() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (configs: Record<string, string>) =>
            batchUpdateConfigs(configs),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["configs"] });
        },
    });
}

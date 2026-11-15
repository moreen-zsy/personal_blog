/**
 * ### 文章相关 Composables
 *
 * 基于 `@tanstack/vue-query` 封装的文章数据请求，统一管理缓存与请求状态。
 *
 * | #  | 函数                    | 类型    | 说明                     |
 * |----|-------------------------|---------|--------------------------|
 * | 1  | `usePublishedArticles`  | query   | 已发布文章列表           |
 * | 2  | `useArticleArchive`     | query   | 归档数据                 |
 * | 3  | `useArticleStats`       | query   | 文章统计                 |
 * | 4  | `useArticleBySlug`      | query   | 通过 slug 获取文章详情   |
 * | 5  | `useArticleById`        | query   | 通过 ID 获取文章详情     |
 * | 6  | `useArticles`           | query   | 后台文章列表(含草稿)     |
 * | 7  | `useCreateArticle`      | mutation| 创建文章                 |
 * | 8  | `useUpdateArticle`      | mutation| 更新文章                 |
 * | 9  | `useDeleteArticle`      | mutation| 删除文章(回收站)         |
 * | 10 | `useRestoreArticle`     | mutation| 恢复文章                 |
 * | 11 | `useForceDeleteArticle` | mutation| 彻底删除(管理员)         |
 * | 12 | `useLikeArticle`        | mutation| 点赞文章                 |
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import { computed, unref, type MaybeRef } from "vue";
import {
    fetchPublishedArticles,
    fetchArticleArchive,
    fetchArticleStats,
    fetchArticleBySlug,
    fetchArticleById,
    fetchArticles,
    createArticle,
    updateArticle,
    deleteArticle,
    restoreArticle,
    forceDeleteArticle,
    likeArticle,
    selectArticleDetail,
    type ArticleListQuery,
    type CreateArticlePayload,
    type PublishedArticleQuery,
    type UpdateArticleVariables,
} from "../../api/axiosAPI/article";

// ======================== Query Composables ========================

/**
 * 获取已发布文章列表
 *
 * - 自动缓存，支持响应式分页参数
 * - 适用于前台首页 / 文章列表页
 *
 * @param query - 分页参数 `{ page, pageSize }`，支持响应式
 */
export function usePublishedArticles(
    query: MaybeRef<PublishedArticleQuery> = { page: 1, pageSize: 10 }
) {
    return useQuery({
        queryKey: computed(() => ["articles", "published", query]),
        queryFn: () => fetchPublishedArticles(unref(query)),
    });
}

/**
 * 获取文章归档数据
 *
 * - 按年月分组返回已发布文章
 * - 适用于归档页面时间轴展示
 */
export function useArticleArchive() {
    return useQuery({
        queryKey: ["articles", "archive"],
        queryFn: () => fetchArticleArchive(),
    });
}

/**
 * 获取文章统计信息
 *
 * - 返回文章总数、各分类文章数等统计数据
 * - 适用于仪表盘 / 首页统计卡片
 */
export function useArticleStats() {
    return useQuery({
        queryKey: ["articles", "stats"],
        queryFn: () => fetchArticleStats(),
    });
}

/**
 * 通过 slug 获取文章详情
 *
 * - `slug` 为响应式参数时自动追踪变化并重新请求
 *
 * @param slug - 文章的 URL slug
 */
export function useArticleBySlug(slug: MaybeRef<string>) {
    return useQuery({
        queryKey: computed(() => ["articles", "slug", slug]),
        queryFn: () => fetchArticleBySlug(unref(slug)),
        enabled: computed(() => !!unref(slug)),
    });
}

/**
 * 通过 ID 获取文章详情
 *
 * - `id` 为响应式参数时自动追踪变化并重新请求
 * - 自动通过 `select` 转换为 `ArticleDetailSelected` 结构
 *   包含 wordCount、readingTime 等派生字段
 *
 * @param id - 文章 ID
 */
export function useArticleById(id: MaybeRef<number | string>) {
    return useQuery({
        queryKey: computed(() => ["articles", "detail", id]),
        queryFn: () => fetchArticleById(unref(id)),
        enabled: computed(() => !!unref(id)),
        select: selectArticleDetail,
    });
}

/**
 * 获取后台文章列表（含草稿、回收站）
 *
 * - 需要认证，支持多条件筛选
 * - 适用于后台文章管理页面
 *
 * @param query - 筛选和分页参数
 */
export function useArticles(query?: MaybeRef<ArticleListQuery>) {
    return useQuery({
        queryKey: computed(() => ["articles", "list", query]),
        queryFn: () => fetchArticles(unref(query)),
    });
}

// ======================== Mutation Composables ========================

/**
 * 创建文章
 *
 * - 成功后自动刷新文章列表缓存
 *
 * @example
 * ```ts
 * const { mutate } = useCreateArticle();
 * mutate({ title: "新文章", content: "正文..." });
 * ```
 */
export function useCreateArticle() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CreateArticlePayload) => createArticle(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["articles"] });
        },
    });
}

/**
 * 更新文章
 *
 * - 成功后同时刷新列表缓存和对应文章详情缓存
 *
 * @example
 * ```ts
 * const { mutate } = useUpdateArticle();
 * mutate({ id: 1, data: { title: "更新标题" } });
 * ```
 */
export function useUpdateArticle() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: UpdateArticleVariables) =>
            updateArticle(id, data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ["articles"] });
            queryClient.invalidateQueries({
                queryKey: ["articles", "detail", variables.id],
            });
        },
    });
}

/**
 * 删除文章（移至回收站）
 *
 * - 成功后刷新文章列表缓存
 */
export function useDeleteArticle() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number | string) => deleteArticle(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["articles"] });
        },
    });
}

/**
 * 恢复已删除的文章
 *
 * - 成功后刷新文章列表缓存
 */
export function useRestoreArticle() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number | string) => restoreArticle(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["articles"] });
        },
    });
}

/**
 * 彻底删除文章（不可恢复，需管理员权限）
 *
 * - 成功后刷新文章列表缓存
 */
export function useForceDeleteArticle() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number | string) => forceDeleteArticle(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["articles"] });
        },
    });
}

/**
 * 点赞文章
 *
 * - 成功后刷新该文章的详情缓存和统计缓存
 */
export function useLikeArticle() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number | string) => likeArticle(id),
        onSuccess: (_, id) => {
            queryClient.invalidateQueries({
                queryKey: ["articles", "detail", id],
            });
            queryClient.invalidateQueries({ queryKey: ["articles", "stats"] });
        },
    });
}

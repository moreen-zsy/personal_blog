/**
 * ### 搜索相关 Composables
 *
 * 基于 `@tanstack/vue-query` 封装的搜索数据请求。
 *
 * | # | 函数          | 类型  | 说明                   |
 * |---|---------------|-------|------------------------|
 * | 1 | `useSearch`   | query | 全文搜索文章(Algolia)  |
 *
 * > 基于 Algolia 引擎，支持关键词、分类、推荐过滤及多种排序。
 */
import { useQuery } from "@tanstack/vue-query";
import { computed, unref, type MaybeRef } from "vue";
import { searchArticles, type SearchQuery } from "../../api/axiosAPI/search";

// ======================== Query Composables ========================

/**
 * 全文搜索文章
 *
 * - 无需认证，前台搜索使用
 * - 搜索条件变化时自动重新请求
 * - 适用于搜索结果页 / 实时搜索
 *
 * @param query - 搜索条件（关键词、分类、排序等）
 *
 * @example
 * ```ts
 * const keyword = ref("Vue3");
 * const { data, isPending } = useSearch({ q: keyword, pageSize: 20 });
 * ```
 */
export function useSearch(query: MaybeRef<SearchQuery>) {
    return useQuery({
        queryKey: computed(() => ["search", query]),
        queryFn: () => searchArticles(unref(query)),
        enabled: computed(() => {
            const q = unref(query);
            return !!q?.q && q.q.trim().length > 0;
        }),
    });
}

/**
 * ### 分类相关 Composables
 *
 * 基于 `@tanstack/vue-query` 封装的分类数据请求。
 *
 * | #  | 函数                    | 类型     | 说明               |
 * |----|-------------------------|----------|--------------------|
 * | 1  | `useCategoryTree`       | query    | 树形分类结构       |
 * | 2  | `useCategoriesWithCount`| query    | 带文章数的分类列表 |
 * | 3  | `useCategoryBySlug`     | query    | 通过 slug 获取     |
 * | 4  | `useCategoryById`       | query    | 通过 ID 获取       |
 * | 5  | `useCategories`         | query    | 分类列表(后台)     |
 * | 6  | `useCreateCategory`     | mutation | 创建分类           |
 * | 7  | `useUpdateCategory`     | mutation | 更新分类           |
 * | 8  | `useDeleteCategory`     | mutation | 删除分类           |
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import { computed, unref, type MaybeRef } from "vue";
import {
    fetchCategoryTree,
    fetchCategoriesWithCount,
    fetchCategoryBySlug,
    fetchCategoryById,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    type CreateCategoryPayload,
    type UpdateCategoryPayload,
    type UpdateCategoryVariables,
} from "../../api/axiosAPI/category";

// ======================== Query Composables ========================

/**
 * 获取树形分类结构
 *
 * - 返回嵌套的分类树，父分类包含 `children` 数组
 * - 适用于前台导航、分类选择器等需要层级展示的场景
 */
export function useCategoryTree() {
    return useQuery({
        queryKey: ["categories", "tree"],
        queryFn: () => fetchCategoryTree(),
    });
}

/**
 * 获取带文章数量的分类列表
 *
 * - 每个分类附带 `articleCount` 字段
 * - 适用于前台分类卡片 / 侧边栏分类展示
 */
export function useCategoriesWithCount() {
    return useQuery({
        queryKey: ["categories", "withCount"],
        queryFn: () => fetchCategoriesWithCount(),
    });
}

/**
 * 通过 slug 获取分类详情
 *
 * @param slug - 分类的 URL slug
 */
export function useCategoryBySlug(slug: MaybeRef<string>) {
    return useQuery({
        queryKey: computed(() => ["categories", "slug", slug]),
        queryFn: () => fetchCategoryBySlug(unref(slug)),
        enabled: computed(() => !!unref(slug)),
    });
}

/**
 * 通过 ID 获取分类详情
 *
 * @param id - 分类 ID
 */
export function useCategoryById(id: MaybeRef<number>) {
    return useQuery({
        queryKey: computed(() => ["categories", "detail", id]),
        queryFn: () => fetchCategoryById(unref(id)),
        enabled: computed(() => !!unref(id)),
    });
}
/**
 * 获取分类列表（后台管理）
 *
 * - 返回平铺的分类数组（无层级嵌套）
 * - 适用于后台分类管理表格
 */
export function useCategories() {
    return useQuery({
        queryKey: ["categories"],
        queryFn: () => fetchCategories(),
    });
}

// ======================== Mutation Composables ========================

/**
 * 创建分类
 *
 * - 成功后刷新所有分类相关缓存（tree / withCount / list）
 *
 * @example
 * ```ts
 * const { mutate } = useCreateCategory();
 * mutate({ name: "前端开发", icon: "folder" });
 * ```
 */
export function useCreateCategory() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CreateCategoryPayload) => createCategory(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["categories"] });
        },
    });
}

/**
 * 更新分类
 *
 * - 成功后刷新所有分类相关缓存
 *
 * @example
 * ```ts
 * const { mutate } = useUpdateCategory();
 * mutate({ id: 1, data: { name: "新名称" } });
 * ```
 */
export function useUpdateCategory() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: UpdateCategoryVariables) =>
            updateCategory(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["categories"] });
        },
    });
}

/**
 * 删除分类
 *
 * - 成功后刷新所有分类相关缓存
 * - ⚠️ 删除分类前请确保该分类下无文章
 */
export function useDeleteCategory() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => deleteCategory(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["categories"] });
        },
    });
}

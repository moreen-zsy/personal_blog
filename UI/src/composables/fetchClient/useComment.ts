/**
 * ### 评论相关 Composables
 *
 * 基于 `@tanstack/vue-query` 封装的评论数据请求。
 *
 * | #  | 函数                    | 类型     | 说明               |
 * |----|-------------------------|----------|--------------------|
 * | 1  | `useCommentsByArticle`  | query    | 按文章获取评论     |
 * | 2  | `useComments`           | query    | 评论列表(后台)     |
 * | 3  | `usePendingComments`    | query    | 待审核评论         |
 * | 4  | `useCommentStats`       | query    | 评论统计           |
 * | 5  | `useCreateComment`      | mutation | 创建评论           |
 * | 6  | `useReplyComment`       | mutation | 回复评论           |
 * | 7  | `useUpdateComment`      | mutation | 更新评论           |
 * | 8  | `useApproveComment`     | mutation | 审核通过           |
 * | 9  | `useRejectComment`      | mutation | 审核拒绝           |
 * | 10 | `useDeleteComment`      | mutation | 删除评论           |
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import { computed, unref, type MaybeRef } from "vue";
import {
    fetchCommentsByArticle,
    fetchComments,
    fetchPendingComments,
    fetchCommentStats,
    createComment,
    replyComment,
    updateComment,
    approveComment,
    rejectComment,
    deleteComment,
    type CommentListQuery,
    type CreateCommentPayload,
    type ReplyCommentVariables,
    type UpdateCommentVariables,
} from "../../api/axiosAPI/comment";

// ======================== Query Composables ========================

/**
 * 按文章 ID 获取评论列表
 *
 * - 无需认证，前台文章详情页使用
 * - 支持分页，返回嵌套的回复结构
 *
 * @param articleId - 文章 ID
 * @param query - 分页参数
 */
export function useCommentsByArticle(
    articleId: MaybeRef<number>,
    query?: MaybeRef<CommentListQuery>
) {
    return useQuery({
        queryKey: computed(() => ["comments", "article", articleId, query]),
        queryFn: () => fetchCommentsByArticle(unref(articleId), unref(query)),
        enabled: computed(() => !!unref(articleId)),
    });
}

/**
 * 获取评论列表（后台管理）
 *
 * - 需要认证
 * - 返回所有评论的分页列表
 *
 * @param query - 分页参数
 */
export function useComments(query?: MaybeRef<CommentListQuery>) {
    return useQuery({
        queryKey: computed(() => ["comments", "list", query]),
        queryFn: () => fetchComments(unref(query)),
    });
}

/**
 * 获取待审核评论
 *
 * - 需要管理员权限
 * - 返回状态为待审核的评论列表
 */
export function usePendingComments() {
    return useQuery({
        queryKey: ["comments", "pending"],
        queryFn: () => fetchPendingComments(),
    });
}

/**
 * 获取评论统计数据
 *
 * - 需要管理员权限
 * - 适用于后台仪表盘统计卡片
 */
export function useCommentStats() {
    return useQuery({
        queryKey: ["comments", "stats"],
        queryFn: () => fetchCommentStats(),
    });
}

// ======================== Mutation Composables ========================

/**
 * 创建评论
 *
 * - 无需认证，访客也可评论
 * - 成功后刷新对应文章的评论列表缓存
 *
 * @example
 * ```ts
 * const { mutate } = useCreateComment();
 * mutate({ articleId: 1, content: "好文章！", nickname: "访客" });
 * ```
 */
export function useCreateComment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CreateCommentPayload) => createComment(data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: ["comments", "article", variables.articleId],
            });
        },
    });
}

/**
 * 回复评论
 *
 * - 无需认证
 * - 成功后刷新对应文章的评论列表缓存
 *
 * @example
 * ```ts
 * const { mutate } = useReplyComment();
 * mutate({ id: 5, data: { content: "谢谢反馈！", nickname: "博主" } });
 * ```
 */
export function useReplyComment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: ReplyCommentVariables) =>
            replyComment(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["comments"] });
        },
    });
}

/**
 * 更新评论
 *
 * - 需要认证
 * - 可更新评论内容或审核状态
 */
export function useUpdateComment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: UpdateCommentVariables) =>
            updateComment(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["comments"] });
        },
    });
}

/**
 * 审核通过评论
 *
 * - 需要管理员权限
 * - 通过后评论将在前台展示
 */
export function useApproveComment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => approveComment(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["comments"] });
        },
    });
}

/**
 * 审核拒绝评论
 *
 * - 需要管理员权限
 * - 拒绝后评论不会在前台展示
 */
export function useRejectComment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => rejectComment(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["comments"] });
        },
    });
}

/**
 * 删除评论
 *
 * - 需要认证
 * - ⚠️ 此操作不可恢复
 */
export function useDeleteComment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => deleteComment(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["comments"] });
        },
    });
}

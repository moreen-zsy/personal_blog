/**
 * ### 邮件相关 Composables
 *
 * 基于 `@tanstack/vue-query` 封装的邮件发送请求。
 *
 * | # | 函数           | 类型     | 说明               |
 * |---|----------------|----------|--------------------|
 * | 1 | `useSendMail`  | mutation | 批量发送邮件       |
 *
 * > 当前仅支持管理员批量发送邮件，无公开查询接口。
 */
import { useMutation } from "@tanstack/vue-query";
import {
    sendBatchMail,
    type SendBatchMailPayload,
} from "../../api/axiosAPI/mail";

// ======================== Mutation Composables ========================

/**
 * 批量发送邮件
 *
 * - 需要管理员权限
 * - 支持 1-500 个收件人
 * - 收件人支持纯邮箱字符串或带模板变量的对象
 * - 邮件正文为 HTML 格式，支持模板插值
 *
 * @example
 * ```ts
 * const { mutate, isPending } = useSendMail();
 * mutate({
 *   recipients: ["user@example.com", { to: "vip@test.com", data: { name: "VIP" } }],
 *   subject: "新文章通知",
 *   html: "<h1>{{title}}</h1><p>{{content}}</p>",
 *   defaultData: { title: "新文章", content: "..." },
 * });
 * ```
 */
export function useSendMail() {
    return useMutation({
        mutationFn: (data: SendBatchMailPayload) => sendBatchMail(data),
    });
}

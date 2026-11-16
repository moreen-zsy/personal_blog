/**
 * tRPC 客户端
 *
 * - 地址默认 http://47.113.218.126:4599/trpc，可用 VITE_API_BASE_URL 覆盖
 * - 每次请求从 authStore 同步读取 token，拼成 Bearer 头
 * - 统一收口错误解析：HTTP 错误消息、zod 字段级 issues
 */
import { createTRPCClient, httpBatchLink, TRPCClientError } from "@trpc/client";
import { useAuthStore } from "@/stores/authStore";
import type { AppRouter } from "./trpc-types";

const API_BASE_URL = String(import.meta.env.VITE_API_BASE_URL || "http://47.113.218.126:4599").replace(/\/$/, "");

export const trpc = createTRPCClient<AppRouter>({
  links: [
    httpBatchLink({
      url: `${API_BASE_URL}/trpc`,
      headers() {
        const { token } = useAuthStore();
        return token ? { Authorization: `Bearer ${token}` } : {};
      },
    }),
  ],
});

/** 服务端 errorFormatter 透出的字段级错误 */
export interface TRPCFieldIssue {
  path?: PropertyKey[];
  message: string;
}

export function getTRPCIssues(error: unknown): TRPCFieldIssue[] {
  if (!(error instanceof TRPCClientError)) return [];

  const data = error.data as { issues?: unknown } | null;
  return Array.isArray(data?.issues) ? (data.issues as TRPCFieldIssue[]) : [];
}

export function getTRPCErrorMessage(error: unknown): string {
  if (error instanceof TRPCClientError) return error.message;
  return error instanceof Error ? error.message : "请求失败，请稍后重试";
}

/**
 * 把服务端的 zod issues 回填到表单字段。
 * @returns 是否至少回填了一个字段（false 表示应该用 toast 展示整体错误）
 */
export function applyTRPCFieldIssues(error: unknown, setFieldError: (path: string, message: string) => void): boolean {
  const issues = getTRPCIssues(error);

  for (const issue of issues) {
    const path = issue.path?.map(String).join(".");
    if (path) setFieldError(path, issue.message);
  }

  return issues.length > 0;
}

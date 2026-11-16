/**
 * REST 基础客户端与响应类型
 *
 * 后端统一响应：{ code, message, data, pagination? }
 * 书页/文章页/管理页都走 /api，真实接口，不再使用本地 mock。
 */
import { createHttpClient, HttpError } from "./fetch";
import { useAuthStore } from "@/stores/authStore";

// 默认留空 = 同源相对路径（/api/...），由 vite proxy / nginx 转发到后端 4599。
// 若前端部署在独立静态服务器且没有反向代理，可填完整后端地址，如 http://47.113.218.126:4599
export const API_BASE_URL = String(import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export const restHttp = createHttpClient({
  baseURL: `${API_BASE_URL}/api/`,
  timeout: 30_000,
  retries: 0,
});

restHttp.interceptors.request.use((_url, init) => {
  const token = useAuthStore().token;
  if (token) {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    init.headers = headers;
  }
});

export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
  pagination?: { page: number; pageSize: number; total: number };
}

export interface PageResult<T> {
  list: T[];
  page: number;
  pageSize: number;
  total: number;
}

export function pageResult<T>(envelope: ApiEnvelope<T[]>): PageResult<T> {
  return {
    list: envelope.data ?? [],
    page: envelope.pagination?.page ?? 1,
    pageSize: envelope.pagination?.pageSize ?? (envelope.data?.length || 10),
    total: envelope.pagination?.total ?? envelope.data?.length ?? 0,
  };
}

export function apiErrorMessage(error: unknown): string {
  if (error instanceof HttpError) {
    const data = error.data as { message?: string; errors?: { field: string; message: string }[] } | undefined;
    if (data?.errors?.length) {
      return data.errors.map((e) => `${e.field}: ${e.message}`).join("; ");
    }
    if (data?.message) return data.message;
    return `${error.status} ${error.statusText}`;
  }
  return error instanceof Error ? error.message : "请求失败，请稍后重试";
}

export const isUnauthorized = (error: unknown): boolean => error instanceof HttpError && error.status === 401;

export const assetUrl = (value?: string | null): string => {
  if (!value) return "";
  if (/^(https?:)?\/\//i.test(value) || value.startsWith("data:")) return value;
  return `${API_BASE_URL}${value.startsWith("/") ? "" : "/"}${value}`;
};

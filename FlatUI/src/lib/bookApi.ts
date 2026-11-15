/**
 * 书籍接口客户端（REST /api/books）
 *
 * 认证优先级：authStore 登录态 > 测试页手动填入的 token。
 * 测试页把 token 存在 localStorage，刷新后仍可用。
 */
import { createHttpClient } from "./fetch";
import { useAuthStore } from "@/stores/authStore";

const API_BASE_URL = String(
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4599"
).replace(/\/$/, "");

const TEST_TOKEN_KEY = "blog.bookApiTest.token";

export const getTestToken = (): string => localStorage.getItem(TEST_TOKEN_KEY) ?? "";
export const setTestToken = (token: string): void => {
  if (token) localStorage.setItem(TEST_TOKEN_KEY, token);
  else localStorage.removeItem(TEST_TOKEN_KEY);
};

export const bookHttp = createHttpClient({
  // 末尾保留斜杠，相对路径才能正确拼到 /api/ 下
  baseURL: `${API_BASE_URL}/api/`,
  timeout: 120_000,
  retries: 0,
});

bookHttp.interceptors.request.use((_url, init) => {
  const token = useAuthStore().token || getTestToken();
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

export interface BookCategoryRef {
  id: number | string;
  name: string;
  slug: string;
  bookCount?: number;
}

export interface BookSummary {
  id: number | string;
  title: string;
  slug: string;
  author: string | null;
  summary: string | null;
  categoryId?: number | string | null;
  category?: BookCategoryRef | null;
  coverColor: number;
  coverImage: string | null;
  volumeCount: number;
  chapterCount: number;
  wordCount: number;
  viewCount: number;
  likeCount: number;
  favoriteCount: number;
  status: number;
  publishedAt: string | null;
  owner?: { id: number; username: string; nickname?: string | null } | null;
  liked?: boolean;
  favorited?: boolean;
  shelf?: ShelfInfo | null;
  createdAt?: string;
}

export interface ShelfInfo {
  readingStatus: number | null;
  rating: string | number | null;
  lastChapterId: number | string | null;
  progress: string | number | null;
}

export interface ChapterMeta {
  type: "chapter";
  id: number | string;
  title: string;
  slug: string;
  sortOrder: number;
  wordCount: number;
  headings: { level: number; text: string; anchor: string }[];
}

export interface VolumeNode {
  type: "volume";
  id: number | string;
  title: string;
  children: ChapterMeta[];
}

export type TocNode = VolumeNode | ChapterMeta;

export interface BookDetail extends BookSummary {
  volumes: { id: number | string; title: string; sortOrder: number }[];
  toc: TocNode[];
  firstChapter: { id: number | string; title: string; slug: string } | null;
}

export interface ChapterDetail {
  id: number | string;
  bookId: number | string;
  volumeId: number | string | null;
  title: string;
  slug: string;
  fileName: string;
  relativePath: string;
  sortOrder: number;
  content: string;
  htmlContent: string;
  headings: { level: number; text: string; anchor: string }[];
  wordCount: number;
}

export interface ChapterResponse {
  chapter: ChapterDetail;
  book: { id: number | string; title: string; slug: string; status: number };
  prev: { id: number | string; title: string; slug: string } | null;
  next: { id: number | string; title: string; slug: string } | null;
}

export interface UploadReport {
  volumes: number;
  chapters: number;
  sections: number;
  images: number;
  wordCount: number;
  skipped: { path: string; reason: string }[];
  warnings: { path: string; message: string }[];
}

export interface UploadResult {
  book: BookSummary;
  report: UploadReport;
}

export interface InteractionResult {
  changed: boolean;
  count: number;
}

/* ------------------------------ 便捷方法 ------------------------------ */

export const bookApi = {
  list: (params: Record<string, unknown>) =>
    bookHttp.get<ApiEnvelope<BookSummary[]>>("books", { params }),

  shelf: (params: Record<string, unknown>) =>
    bookHttp.get<ApiEnvelope<BookSummary[]>>("books/shelf", { params }),

  /** 我的书籍（含草稿/回收站） */
  mine: (params: Record<string, unknown>) =>
    bookHttp.get<ApiEnvelope<BookSummary[]>>("books/mine", { params }),

  /** 管理员书籍列表（全部用户/状态） */
  admin: (params: Record<string, unknown>) =>
    bookHttp.get<ApiEnvelope<BookSummary[]>>("books/admin", { params }),

  detail: (id: number | string) =>
    bookHttp.get<ApiEnvelope<BookDetail>>(`books/${id}`),

  detailBySlug: (slug: string) =>
    bookHttp.get<ApiEnvelope<BookDetail>>(`books/slug/${slug}`),

  chapter: (bookId: number | string, chapterId: number | string) =>
    bookHttp.get<ApiEnvelope<ChapterResponse>>(`books/${bookId}/chapters/${chapterId}`),

  upload: (form: FormData) =>
    bookHttp.post<ApiEnvelope<UploadResult>>("books/upload", form, { timeout: 300_000 }),

  update: (id: number | string, data: Record<string, unknown>) =>
    bookHttp.put<ApiEnvelope<BookSummary>>(`books/${id}`, data),

  remove: (id: number | string) => bookHttp.delete<ApiEnvelope<null>>(`books/${id}`),
  restore: (id: number | string) => bookHttp.post<ApiEnvelope<null>>(`books/${id}/restore`),
  forceDelete: (id: number | string) => bookHttp.delete<ApiEnvelope<null>>(`books/${id}/force`),

  setShelf: (id: number | string, data: { readingStatus?: number | null; rating?: number | null }) =>
    bookHttp.put<ApiEnvelope<ShelfInfo>>(`books/${id}/shelf`, data),
  removeShelf: (id: number | string) => bookHttp.delete<ApiEnvelope<null>>(`books/${id}/shelf`),

  like: (id: number | string) => bookHttp.post<ApiEnvelope<InteractionResult>>(`books/${id}/like`),
  unlike: (id: number | string) => bookHttp.delete<ApiEnvelope<InteractionResult>>(`books/${id}/like`),
  favorite: (id: number | string) =>
    bookHttp.post<ApiEnvelope<InteractionResult>>(`books/${id}/favorite`),
  unfavorite: (id: number | string) =>
    bookHttp.delete<ApiEnvelope<InteractionResult>>(`books/${id}/favorite`),
  view: (id: number | string) => bookHttp.post<ApiEnvelope<{ counted: boolean }>>(`books/${id}/view`),
};

/** 把 HttpError 里的服务端 message 提取出来 */
export function apiErrorMessage(error: unknown): string {
  const data = (error as { data?: unknown })?.data as
    | { message?: string; errors?: { field: string; message: string }[] }
    | undefined;
  if (data?.errors?.length) {
    return data.errors.map((e) => `${e.field}: ${e.message}`).join("; ");
  }
  if (data?.message) return data.message;
  return error instanceof Error ? error.message : "请求失败";
}

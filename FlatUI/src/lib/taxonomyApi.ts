import { restHttp, type ApiEnvelope } from "./rest";
import type { CategoryRef, TagRef } from "./articleApi";

export interface BookCategory {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  sortOrder?: number;
  bookCount?: number;
}

export const categoryApi = {
  withCount: () =>
    restHttp.get<ApiEnvelope<CategoryRef[]>>("categories/with-count"),
  tree: () => restHttp.get<ApiEnvelope<CategoryRef[]>>("categories/tree"),
  list: () => restHttp.get<ApiEnvelope<CategoryRef[]>>("categories"),
  create: (data: { name: string; description?: string; sortOrder?: number }) =>
    restHttp.post<ApiEnvelope<CategoryRef>>("categories", data),
  update: (
    id: number | string,
    data: { name?: string; description?: string; sortOrder?: number }
  ) => restHttp.put<ApiEnvelope<CategoryRef>>(`categories/${id}`, data),
  remove: (id: number | string) =>
    restHttp.delete<ApiEnvelope<null>>(`categories/${id}`),
};

export const tagApi = {
  cloud: () => restHttp.get<ApiEnvelope<TagRef[]>>("tags/cloud"),
  list: (page = 1, pageSize = 100) =>
    restHttp.get<ApiEnvelope<TagRef[]>>("tags", { params: { page, pageSize } }),
  create: (data: { name: string; color?: string; categoryId: number }) =>
    restHttp.post<ApiEnvelope<TagRef>>("tags", data),
  update: (id: number | string, data: { name?: string; color?: string; categoryId?: number | null }) =>
    restHttp.put<ApiEnvelope<TagRef>>(`tags/${id}`, data),
  remove: (id: number | string) => restHttp.delete<ApiEnvelope<null>>(`tags/${id}`),
};

export const bookCategoryApi = {
  list: () => restHttp.get<ApiEnvelope<BookCategory[]>>("book-categories"),
  create: (data: { name: string; description?: string; sortOrder?: number }) =>
    restHttp.post<ApiEnvelope<BookCategory>>("book-categories", data),
  update: (
    id: number | string,
    data: { name?: string; description?: string; sortOrder?: number }
  ) => restHttp.put<ApiEnvelope<BookCategory>>(`book-categories/${id}`, data),
  remove: (id: number | string) =>
    restHttp.delete<ApiEnvelope<null>>(`book-categories/${id}`),
};

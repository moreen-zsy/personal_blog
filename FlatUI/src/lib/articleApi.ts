import { restHttp, type ApiEnvelope } from "./rest";

export interface AuthorRef {
  id: number;
  username: string;
  nickname?: string | null;
  avatar?: string | null;
}

export interface CategoryRef {
  id: number;
  name: string;
  slug: string;
  articleCount?: number;
  description?: string | null;
  parentId?: number | null;
  sortOrder?: number;
}

export interface TagRef {
  id: number;
  name: string;
  slug: string;
  color?: string | null;
  categoryId?: number | null;
  category?: CategoryRef | null;
  articleCount?: number;
}

export type ArticleStatus = 0 | 1 | 2;

export interface ArticleListItem {
  id: number;
  title: string;
  slug: string;
  summary?: string | null;
  coverImage?: string | null;
  categoryId?: number | null;
  authorId?: number;
  viewCount: number;
  likeCount: number;
  favoriteCount: number;
  commentCount: number;
  isTop?: number;
  isRecommend?: number;
  status: ArticleStatus;
  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  author?: AuthorRef | null;
  category?: CategoryRef | null;
  tags?: TagRef[];
  liked?: boolean;
  favorited?: boolean;
}

export interface ArticleDetail extends ArticleListItem {
  content: string;
  htmlContent?: string | null;
}

export interface ArticleWritePayload {
  title: string;
  content: string;
  summary?: string;
  coverImage?: string;
  categoryId?: number | null;
  tagIds?: number[];
  status?: ArticleStatus;
  isTop?: number;
  isRecommend?: number;
}

export interface PublishedArticleQuery {
  page?: number;
  pageSize?: number;
  categoryId?: number;
  tagId?: number;
  keyword?: string;
  sort?:
    | "publishedAt:desc"
    | "publishedAt:asc"
    | "viewCount:desc"
    | "likeCount:desc"
    | "favoriteCount:desc"
    | "commentCount:desc";
}

export interface ManageArticleQuery {
  page?: number;
  pageSize?: number;
  status?: ArticleStatus;
  categoryId?: number;
  tagId?: number;
  authorId?: number;
  keyword?: string;
  isTop?: number;
  isRecommend?: number;
}

export const articleApi = {
  published: (params: PublishedArticleQuery) =>
    restHttp.get<ApiEnvelope<ArticleListItem[]>>("articles/published", {
      params: params as unknown as Record<string, unknown>,
    }),
  detail: (id: number | string) =>
    restHttp.get<ApiEnvelope<ArticleDetail>>(`articles/${id}`),
  detailBySlug: (slug: string) =>
    restHttp.get<ApiEnvelope<ArticleDetail>>(`articles/slug/${slug}`),
  /** 我的文章 / 管理员文章列表（后端按角色收口权限） */
  list: (params: ManageArticleQuery) =>
    restHttp.get<ApiEnvelope<ArticleListItem[]>>("articles", {
      params: params as unknown as Record<string, unknown>,
    }),
  create: (data: ArticleWritePayload) =>
    restHttp.post<ApiEnvelope<ArticleDetail>>("articles", data),
  update: (id: number | string, data: Partial<ArticleWritePayload>) =>
    restHttp.put<ApiEnvelope<ArticleDetail>>(`articles/${id}`, data),
  remove: (id: number | string) =>
    restHttp.delete<ApiEnvelope<null>>(`articles/${id}`),
  restore: (id: number | string) =>
    restHttp.post<ApiEnvelope<null>>(`articles/${id}/restore`),
  forceDelete: (id: number | string) =>
    restHttp.delete<ApiEnvelope<null>>(`articles/${id}/force`),
  like: (id: number | string) =>
    restHttp.post<ApiEnvelope<{ changed: boolean; count: number }>>(`articles/${id}/like`),
  unlike: (id: number | string) =>
    restHttp.delete<ApiEnvelope<{ changed: boolean; count: number }>>(`articles/${id}/like`),
  favorite: (id: number | string) =>
    restHttp.post<ApiEnvelope<{ changed: boolean; count: number }>>(`articles/${id}/favorite`),
  unfavorite: (id: number | string) =>
    restHttp.delete<ApiEnvelope<{ changed: boolean; count: number }>>(`articles/${id}/favorite`),
  view: (id: number | string) =>
    restHttp.post<ApiEnvelope<{ counted: boolean }>>(`articles/${id}/view`),
  stats: () =>
    restHttp.get<ApiEnvelope<{ status: number; count: number }[]>>("articles/stats"),
};

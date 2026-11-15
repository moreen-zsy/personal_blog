import { restHttp, type ApiEnvelope } from "./rest";

export interface CommentItem {
  id: number;
  articleId: number;
  parentId?: number | null;
  userId?: number | null;
  nickname?: string | null;
  email?: string | null;
  website?: string | null;
  content: string;
  status: number;
  createdAt: string;
  updatedAt?: string;
  user?: { id: number; username: string; nickname?: string | null; avatar?: string | null } | null;
  replies?: CommentItem[];
}

export interface CommentCreatePayload {
  articleId: number;
  content: string;
  parentId?: number;
  nickname?: string;
  email?: string;
  website?: string;
}

export const commentApi = {
  byArticle: (articleId: number | string, page = 1, pageSize = 10) =>
    restHttp.get<ApiEnvelope<CommentItem[]>>(`comments/article/${articleId}`, {
      params: { page, pageSize },
    }),
  create: (data: CommentCreatePayload) =>
    restHttp.post<ApiEnvelope<CommentItem>>("comments", data),
  reply: (id: number | string, data: { content: string; nickname?: string }) =>
    restHttp.post<ApiEnvelope<CommentItem>>(`comments/${id}/reply`, data),
  remove: (id: number | string) =>
    restHttp.delete<ApiEnvelope<null>>(`comments/${id}`),
  pending: (page = 1, pageSize = 20) =>
    restHttp.get<ApiEnvelope<CommentItem[]>>("comments/pending", { params: { page, pageSize } }),
  approve: (id: number | string) =>
    restHttp.put<ApiEnvelope<null>>(`comments/${id}/approve`),
  reject: (id: number | string) =>
    restHttp.put<ApiEnvelope<null>>(`comments/${id}/reject`),
};

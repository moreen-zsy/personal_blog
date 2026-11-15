/**
 * 后端返回形状的前端侧类型
 *
 * API 的 dist-types 里部分 output 推导成了 Paginated<unknown>，
 * 这里按实际接口返回（见 trpc/api-map.md 与真实响应）补齐类型，
 * 查询边界处做一次断言收口，组件内即可获得完整类型提示。
 */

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
}

export interface TagRef {
  id: number;
  name: string;
  slug: string;
  color?: string | null;
  articleCount?: number;
}

export interface Paginated<T> {
  list: T[];
  page: number;
  pageSize: number;
  total: number;
}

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
  commentCount: number;
  isTop?: number;
  isRecommend?: number;
  status?: number;
  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  author?: AuthorRef | null;
  category?: CategoryRef | null;
  tags?: TagRef[];
}

export interface ArticleDetail extends ArticleListItem {
  content: string;
  htmlContent?: string | null;
}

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
  user?: AuthorRef | null;
  replies?: CommentItem[];
}

export interface CategoryWithCount extends CategoryRef {
  description?: string | null;
  icon?: string | null;
  sortOrder?: number;
  articleCount?: number;
  parentId?: number | null;
}

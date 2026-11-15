/**
 * TanStack Query 的 queryKey 集中管理
 *
 * 约定：所有 key 都从 qk 取，方便按前缀批量失效：
 *   queryClient.invalidateQueries({ queryKey: qk.article.all })
 */
export const qk = {
  auth: {
    all: ["auth"] as const,
    me: ["auth", "me"] as const,
  },
  article: {
    all: ["article"] as const,
    /** 已发布文章无限滚动（筛选参数进入 key） */
    infinite: (params: Record<string, unknown> = {}) =>
      ["article", "infinite", params] as const,
    published: (params: Record<string, unknown> = {}) =>
      ["article", "published", params] as const,
    manage: (params: Record<string, unknown> = {}) =>
      ["article", "manage", params] as const,
    byId: (id: number) => ["article", "byId", id] as const,
  },
  book: {
    all: ["book"] as const,
    list: (params: Record<string, unknown> = {}) =>
      ["book", "list", params] as const,
    mine: (params: Record<string, unknown> = {}) =>
      ["book", "mine", params] as const,
    admin: (params: Record<string, unknown> = {}) =>
      ["book", "admin", params] as const,
    shelf: (params: Record<string, unknown> = {}) =>
      ["book", "shelf", params] as const,
    detail: (id: number | string) => ["book", "detail", String(id)] as const,
    chapter: (bookId: number | string, chapterId: number | string) =>
      ["book", "chapter", String(bookId), String(chapterId)] as const,
  },
  comment: {
    all: ["comment"] as const,
    byArticle: (articleId: number) => ["comment", "byArticle", articleId] as const,
    pending: ["comment", "pending"] as const,
  },
  category: {
    all: ["category"] as const,
    withCount: ["category", "withCount"] as const,
    tree: ["category", "tree"] as const,
    list: ["category", "list"] as const,
    book: ["bookCategory"] as const,
  },
  tag: {
    all: ["tag"] as const,
    cloud: ["tag", "cloud"] as const,
    list: ["tag", "list"] as const,
  },
  health: {
    check: ["health", "check"] as const,
  },
  link: {
    enabled: ["link", "enabled"] as const,
  },
  siteConfig: {
    siteInfo: ["siteConfig", "siteInfo"] as const,
  },
} as const;

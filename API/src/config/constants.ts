/**
 * 不加const ,推断为 { ADMIN: number; USER: number }
 * 加了 as const, {  readonly ADMIN: 0, readonly USER: 1 }
 */
// 角色常量
export const ROLE = {
  ADMIN: 0,
  USER: 1,
} as const;

// 文章状态
export const ARTICLE_STATUS = {
  DRAFT: 0,
  PUBLISHED: 1,
  RECYCLED: 2,
} as const;

// 用户状态
export const USER_STATUS = {
  DISABLED: 0,
  ACTIVE: 1,
} as const;

// 评论状态
export const COMMENT_STATUS = {
  PENDING: 0,
  APPROVED: 1,
  REJECTED: 2,
} as const;

// 友链状态
export const LINK_STATUS = {
  DISABLED: 0,
  ENABLED: 1,
} as const;

// 书籍状态
export const BOOK_STATUS = {
  DRAFT: 0,
  PUBLISHED: 1,
  RECYCLED: 2,
} as const;

// 用户书架阅读状态
export const READING_STATUS = {
  WANT: 0,
  READING: 1,
  DONE: 2,
} as const;

export const READING_STATUS_LABEL: Record<number, "want" | "reading" | "done"> = {
  [READING_STATUS.WANT]: "want",
  [READING_STATUS.READING]: "reading",
  [READING_STATUS.DONE]: "done",
};

export const READING_STATUS_VALUE: Record<string, number> = {
  want: READING_STATUS.WANT,
  reading: READING_STATUS.READING,
  done: READING_STATUS.DONE,
};

// 互动对象与动作
export const INTERACTION_TARGET = {
  ARTICLE: "article",
  BOOK: "book",
} as const;

export const INTERACTION_ACTION = {
  LIKE: "like",
  FAVORITE: "favorite",
} as const;

export type InteractionTarget =
  (typeof INTERACTION_TARGET)[keyof typeof INTERACTION_TARGET];
export type InteractionAction =
  (typeof INTERACTION_ACTION)[keyof typeof INTERACTION_ACTION];

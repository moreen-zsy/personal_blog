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

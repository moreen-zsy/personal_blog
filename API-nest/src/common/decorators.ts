import { applyDecorators, createParamDecorator, ExecutionContext, SetMetadata } from "@nestjs/common";
import { CacheKey, CacheTTL as NestCacheTTL } from "@nestjs/cache-manager";
import type { AuthUser } from "./types.js";

/** 元数据键 */
export const IS_PUBLIC_KEY = "isPublic";
export const OPTIONAL_AUTH_KEY = "optionalAuth";
export const ROLES_KEY = "roles";
export const CLEAR_CACHE_KEY = "cache:clear";

/** 公开接口（跳过登录校验，等价于旧版不挂 authenticate 中间件） */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/**
 * 可选登录（解析 Bearer token 但不拦截，等价于旧版 optionalAuth 中间件）：
 * 登录用户带出 req.user，未登录/坏 token 照常放行。
 */
export const OptionalAuth = () => SetMetadata(OPTIONAL_AUTH_KEY, true);

/** 角色限制（等价于旧版 requireAdmin 中间件） */
export const Roles = (...roles: number[]) => SetMetadata(ROLES_KEY, roles);

/** 注入当前登录用户 */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser | undefined => {
  const req = ctx.switchToHttp().getRequest();
  return req.user;
});

/** 多缓存键生成函数（用于 ClearCache，总是返回 string[]） */
export type CacheKeyListGenerator = (req: {
  method: string;
  originalUrl: string;
  params: Record<string, string>;
}) => string[];

/**
 * 响应缓存（@nestjs/cache-manager 装饰器，由 AppCacheInterceptor 执行）
 *
 * @CacheTTL(60)               缓存 60 秒（键：api:<method>:<originalUrl>）
 * @CacheTTL(60, "dtos")       追加业务维度（键：api:<method>:<originalUrl>:dtos）
 * @CacheKey 也可以直接传函数，按请求动态生成（如 slug 详情）。
 *
 * 注意：CacheManager 的 ttl 单位为毫秒，这里统一按「秒」暴露，内部换算。
 */
export const CacheTTL = (ttl = 60, key?: string | ((ctx: ExecutionContext) => string)) =>
  applyDecorators(NestCacheTTL(ttl * 1000), ...(key ? [CacheKey(key)] : []));

/**
 * 响应完成后清除缓存（等价于旧版 clearCache 中间件）。
 * pattern 可以是精确 key、通配 pattern、生成 key 列表的函数，或它们的数组。
 */
export const ClearCache = (patterns: string | CacheKeyListGenerator | (string | CacheKeyListGenerator)[]) =>
  SetMetadata(CLEAR_CACHE_KEY, patterns);

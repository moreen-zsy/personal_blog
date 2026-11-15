import { ExecutionContext, Injectable } from "@nestjs/common";
import { CACHE_KEY_METADATA, CacheInterceptor, CacheTTL } from "@nestjs/cache-manager";
import { Reflector } from "@nestjs/core";
import { RedisCacheStore } from "./redis-cache.store.js";

/**
 * 响应缓存拦截器（@nestjs/cache-manager 的 CacheInterceptor 子类）
 *
 * 只覆写缓存键规则，对齐旧版 cacheResponse 中间件（API/src/middlewares/cache.ts）：
 *
 *   api:<method>:<originalUrl>            → 默认键，如 api:GET:/api/articles/published
 *   api:<method>:<originalUrl>:<@CacheKey> → 指定业务维度（如文章 slug 详情）
 *
 * @ClearCache 的 pattern 与旧版缓存数据均依赖该规则。
 * 命中/写入、TTL、X-Cache 响应头等行为沿用框架实现；
 * 由于注册在 ResponseInterceptor 之前，缓存的是最终响应包 {code,message,data}
 * （首个使用者：ResponseInterceptor 会把命中结果原样透传，不做二次包装）。
 */
@Injectable()
export class AppCacheInterceptor extends CacheInterceptor {
  protected trackBy(context: ExecutionContext): Promise<string | undefined | null> | string | undefined | null {
    const req = context.switchToHttp().getRequest<{
      method: string;
      originalUrl: string;
    }>();
    const base = RedisCacheStore.keyOf(req);

    const explicit = this.reflector.get<string | ((ctx: ExecutionContext) => string) | undefined>(
      CACHE_KEY_METADATA,
      context.getHandler()
    );
    if (!explicit) return base;

    const suffix = typeof explicit === "function" ? explicit(context) : explicit;
    return suffix ? `${base}:${suffix}` : undefined;
  }
}

export { CacheTTL };

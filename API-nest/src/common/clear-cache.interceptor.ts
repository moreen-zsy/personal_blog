import {
    CallHandler,
    ExecutionContext,
    Injectable,
    NestInterceptor,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Observable, tap } from "rxjs";
import logger from "../utils/logger.js";
import {
    CLEAR_CACHE_KEY,
    CacheKeyListGenerator,
} from "./decorators.js";
import { RedisCacheStore } from "./redis-cache.store.js";

type ClearPatterns =
    | string
    | CacheKeyListGenerator
    | (string | CacheKeyListGenerator)[];

/**
 * 缓存失效拦截器（配合 @ClearCache 使用，全局注册）
 *
 * 对齐旧版 clearCache 中间件（API/src/middlewares/cache.ts）：
 * 请求成功完成后，按 pattern 异步清理缓存（不阻塞响应，也不影响失败的请求）。
 * 响应缓存本身由 @nestjs/cache-manager 的 CacheInterceptor（@CacheTTL）负责。
 */
@Injectable()
export class ClearCacheInterceptor implements NestInterceptor {
    constructor(
        private readonly store: RedisCacheStore,
        private readonly reflector: Reflector
    ) {}

    intercept(
        context: ExecutionContext,
        next: CallHandler
    ): Observable<unknown> {
        const patterns = this.reflector.get<ClearPatterns | undefined>(
            CLEAR_CACHE_KEY,
            context.getHandler()
        );
        if (!patterns) return next.handle();

        const req = context.switchToHttp().getRequest();
        return next.handle().pipe(tap({ next: () => this.clear(patterns, req) }));
    }

    private clear(patterns: ClearPatterns, req: unknown) {
        const list = Array.isArray(patterns) ? patterns : [patterns];
        const resolved: string[] = [];
        for (const p of list) {
            if (typeof p === "function") {
                resolved.push(...p(req as never));
            } else {
                resolved.push(p);
            }
        }
        this.store
            .delPatterns(resolved)
            .then(() =>
                logger.info(`[Cache] 清除缓存: ${resolved.join(", ")}`)
            )
            .catch(() => {});
    }
}

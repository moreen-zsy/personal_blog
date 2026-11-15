/**
 * Jest 专用替身：@nestjs/cache-manager 与 cache-manager 只发布 ESM 产物，
 * Jest 的 CJS 运行环境无法 require。这里提供 CJS 版实现，语义与真实包一致：
 *   - CacheModule.register / registerAsync
 *   - CacheInterceptor（GET 缓存、@CacheTTL 毫秒、@CacheKey、X-Cache 头、命中重放）
 *   - Cache / CACHE_MANAGER、CacheTTL / CacheKey 装饰器
 * 存储在内存中（stores 参数被忽略），不依赖 Redis。
 */
import { Inject, Injectable, Logger, Module, Optional, SetMetadata } from "@nestjs/common";
import { HttpAdapterHost, Reflector } from "@nestjs/core";
import { of } from "rxjs";
import { tap } from "rxjs/operators";

export const CACHE_MANAGER = "CACHE_MANAGER";
export const CACHE_KEY_METADATA = "cache_module:cache_key";
export const CACHE_TTL_METADATA = "cache_module:cache_ttl";

/** 占位类型：真实实现为 Cache，测试里作为注入令牌使用 */
export class Cache {}

const memory = new Map<string, { value: unknown; expiresAt: number }>();

const memoryCache = {
  async get<T>(key: string): Promise<T | undefined> {
    const hit = memory.get(key);
    if (!hit) return undefined;
    if (hit.expiresAt <= Date.now()) {
      memory.delete(key);
      return undefined;
    }
    return hit.value as T;
  },
  async set<T>(key: string, value: T, ttl?: number): Promise<T> {
    memory.set(key, {
      value,
      expiresAt: ttl && ttl > 0 ? Date.now() + ttl : Number.POSITIVE_INFINITY,
    });
    return value;
  },
  async del(key: string): Promise<boolean> {
    return memory.delete(key);
  },
  async reset(): Promise<void> {
    memory.clear();
  },
  __memory: memory,
};

export const CacheTTL = (ttl: number) => SetMetadata(CACHE_TTL_METADATA, ttl);
export const CacheKey = (key: string | ((ctx: unknown) => string)) => SetMetadata(CACHE_KEY_METADATA, key);

@Injectable()
export class CacheInterceptor {
  protected readonly cacheManager = memoryCache;
  protected allowedMethods = ["GET"];

  constructor(
    @Optional() @Inject(CACHE_MANAGER) _cacheManager: unknown,
    protected readonly reflector: Reflector,
    @Optional() private readonly httpAdapterHost?: HttpAdapterHost
  ) {}

  async intercept(context: any, next: any): Promise<any> {
    const key = await this.trackBy(context);
    const ttl =
      this.reflector.get(CACHE_TTL_METADATA, context.getHandler()) ??
      this.reflector.get(CACHE_TTL_METADATA, context.getClass()) ??
      null;
    if (!key) return next.handle();

    try {
      const value = await memoryCache.get(key);
      this.setHeadersWhenHttp(context, value);
      if (value !== undefined && value !== null) return of(value);

      return next.handle().pipe(
        tap(async (response: unknown) => {
          await memoryCache.set(key, response, typeof ttl === "number" ? ttl : undefined);
        })
      );
    } catch {
      return next.handle();
    }
  }

  protected trackBy(context: any): Promise<string | undefined | null> | string | undefined | null {
    const explicit = this.reflector.get(CACHE_KEY_METADATA, context.getHandler());
    if (explicit) {
      return typeof explicit === "function" ? explicit(context) : explicit;
    }
    const req = context.switchToHttp().getRequest();
    if (!this.allowedMethods.includes(req.method)) return undefined;
    return req.originalUrl ?? req.url;
  }

  protected setHeadersWhenHttp(context: any, value: unknown) {
    if (context.getType?.() !== "http") return;
    try {
      const res = context.switchToHttp().getResponse();
      res.set?.("X-Cache", value === undefined || value === null ? "MISS" : "HIT");
    } catch {
      /* 响应对象不可用时忽略 */
    }
  }
}

@Module({})
export class CacheModule {
  static register(_options: Record<string, unknown> = {}) {
    return {
      module: CacheModule,
      global: false,
      providers: [
        { provide: CACHE_MANAGER, useValue: memoryCache },
        { provide: Cache, useValue: memoryCache },
      ],
      exports: [CACHE_MANAGER, Cache],
    };
  }

  static registerAsync(_options: Record<string, unknown> = {}) {
    return {
      module: CacheModule,
      global: true,
      providers: [
        { provide: CACHE_MANAGER, useValue: memoryCache },
        { provide: Cache, useValue: memoryCache },
      ],
      exports: [CACHE_MANAGER, Cache],
    };
  }
}

export const KeyvAdapter = class {
  constructor(public readonly store?: unknown) {}
};

/** 测试用：清空内存缓存（等价于 flushdb） */
export const __resetCache = () => memory.clear();

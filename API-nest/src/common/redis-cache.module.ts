import { CacheModule } from "@nestjs/cache-manager";
import { Global, Module } from "@nestjs/common";
import { KeyvAdapter } from "cache-manager";
import { CacheService } from "./cache.service.js";
import { ClearCacheInterceptor } from "./clear-cache.interceptor.js";
import { RedisCacheStore } from "./redis-cache.store.js";

/**
 * 缓存模块（全局）
 *
 * 统一缓存基础设施出口：
 *   - CacheModule（@nestjs/cache-manager）→ 存储为 Redis，供 @CacheTTL 使用
 *   - CacheService                        → 业务方法内手动读写缓存
 *   - ClearCacheInterceptor               → @ClearCache(pattern) 的缓存失效
 *
 * 注意：cache-manager@7 的 store 必须经 KeyvAdapter 包装，
 * 否则 Keyv 会拒绝该实例（Invalid storage adapter）。
 */
@Global()
@Module({
  imports: [
    CacheModule.register({
      stores: [new KeyvAdapter(new RedisCacheStore())],
    }),
  ],
  providers: [RedisCacheStore, CacheService, ClearCacheInterceptor],
  exports: [CacheModule, RedisCacheStore, CacheService, ClearCacheInterceptor],
})
export class RedisCacheModule {}

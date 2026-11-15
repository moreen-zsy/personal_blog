import { Inject, Injectable } from "@nestjs/common";
import { CACHE_MANAGER, Cache } from "@nestjs/cache-manager";
import logger from "../utils/logger.js";

/**
 * 业务缓存服务
 *
 * 面向「服务层内部手动读写缓存」场景，底层为 CacheModule 配置的 Redis store。
 * Redis 不可用时读写均降级为缓存未命中，不影响接口可用性。
 */
@Injectable()
export class CacheService {
  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

  async get<T>(key: string): Promise<T | null> {
    try {
      return (await this.cache.get<T>(key)) ?? null;
    } catch {
      return null;
    }
  }

  /** @param ttl 有效期（秒） */
  async set(key: string, value: unknown, ttl: number): Promise<void> {
    try {
      await this.cache.set(key, value, ttl * 1000);
    } catch (err) {
      logger.error("缓存写入失败:", err);
    }
  }

  async del(key: string): Promise<void> {
    await this.cache.del(key);
  }
}

import { Injectable } from "@nestjs/common";
import type { CacheManagerStore } from "cache-manager";
import { getClient } from "../config/redis_config.js";
import logger from "../utils/logger.js";

/** 业务缓存键前缀（对齐旧版 api: 命名空间下的键结构） */
export const CACHE_KEY_PREFIX = "api:";

/**
 * Redis 缓存存储（cache-manager@7 的 CacheManagerStore 实现）
 *
 * 通过 `new KeyvAdapter(new RedisCacheStore())` 注册给 CacheModule，
 * 由 @nestjs/cache-manager 的 CacheInterceptor 驱动（@CacheTTL）。
 *
 * 序列化约定：CacheManagerStore 的 set 收到的已是 KeyvAdapter 序列化后的字符串，
 * 这里原样写入 Redis，get 原样返回，由适配器负责反序列化。
 *
 * 客户端惰性获取（每次操作时向 redis_config 取已连接实例），
 * 避免与 RedisModule 的初始化顺序耦合，也便于 e2e 用 jest.mock 替换连接。
 * Redis 不可用时不抛错（记日志后视为缓存未命中），
 * 保持旧版「Redis 挂掉接口仍可直连数据库」的兜底语义。
 */
@Injectable()
export class RedisCacheStore implements CacheManagerStore {
  readonly name = "redis";

  /** 缓存键生成规则 @ClearCache 的 pattern 依赖它，改动需同步清理规则 */
  static keyOf(req: { method: string; originalUrl: string }): string {
    return `${CACHE_KEY_PREFIX}${req.method}:${req.originalUrl}`;
  }

  async get<T>(key: string): Promise<T | undefined> {
    try {
      const value = await (await getClient()).get(key);
      return value === null ? undefined : (value as unknown as T);
    } catch (err) {
      logger.error(`[Cache] 读取失败 ${key}:`, err);
      return undefined;
    }
  }

  async mget<T>(...keys: string[]): Promise<(T | undefined)[]> {
    return Promise.all(keys.map((key) => this.get<T>(key)));
  }

  async set<T>(key: string, value: T, ttl?: number): Promise<T> {
    try {
      const client = await getClient();
      const payload = typeof value === "string" ? value : JSON.stringify(value);
      if (typeof ttl === "number" && ttl > 0) {
        // node-redis 的 setEx 以秒为单位，CacheManager 的 ttl 为毫秒
        await client.setEx(key, Math.max(1, Math.ceil(ttl / 1000)), payload);
      } else {
        await client.set(key, payload);
      }
    } catch (err) {
      logger.error(`[Cache] 写入失败 ${key}:`, err);
    }
    return value;
  }

  async mset<T>(list: { key: string; value: T; ttl?: number }[]): Promise<void> {
    await Promise.all(list.map(({ key, value, ttl }) => this.set(key, value, ttl)));
  }

  async del(key: string): Promise<void> {
    try {
      await (await getClient()).del(key);
    } catch (err) {
      logger.error(`[Cache] 删除失败 ${key}:`, err);
    }
  }

  async mdel(...keys: string[]): Promise<void> {
    await Promise.all(keys.map((key) => this.del(key)));
  }

  /** 剩余有效期（毫秒）；-1 表示无过期时间 */
  async ttl(key: string): Promise<number> {
    try {
      const ms = await (await getClient()).pTTL(key);
      return ms === -2 ? 0 : ms;
    } catch {
      return 0;
    }
  }

  async keys(): Promise<string[]> {
    try {
      return await (await getClient()).keys(`${CACHE_KEY_PREFIX}*`);
    } catch (err) {
      logger.error("[Cache] 读取键列表失败:", err);
      return [];
    }
  }

  async reset(): Promise<void> {
    await this.delPatterns([`${CACHE_KEY_PREFIX}*`]);
  }

  /** @ClearCache(pattern) 依赖：按通配符批量删除 */
  async delPatterns(patterns: string[]): Promise<void> {
    try {
      const client = await getClient();
      await Promise.all(
        patterns.map((pattern) => client.keys(pattern).then((keys) => (keys.length > 0 ? client.del(keys) : null)))
      );
    } catch (err) {
      logger.error("[Cache] 按 pattern 清除失败:", err);
    }
  }
}

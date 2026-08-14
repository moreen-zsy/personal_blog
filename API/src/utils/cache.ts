/**
 * 提供redis 缓存工具，帮助查找，清除，缓存纳入。 这些
 */
import { getClient } from "../config/redis_config.js";

const DEFAULT_TTL = 300; //默认缓存5分钟
const NULL_PLACEHOLDER = "__NULL__"; //空缓存占位符
const NULL_TTL = 60; //空值缓存1分钟

/**
 * 获取redis客户端实例
 */

async function redis() {
    return await getClient();
}

/**
 * 设置缓存
 * @param {string} key - 缓存键
 * @param {any} value - 缓存值
 * @param {number} ttl - 过期时间（秒）
 */
export async function setCache<T>(
    key: string,
    value: T,
    ttl = DEFAULT_TTL
): Promise<void> {
    const client = await redis();
    const data = JSON.stringify(value);
    await client.setEx(key, ttl, data);
}

/**
 * 获取缓存
 * @param {string} key - 缓存键
 * @returns {any|null} 缓存值或null
 */
export async function getCache<T = any>(key: string): Promise<T | null> {
    const client = await redis();
    const data = await client.get(key);
    if (!data) return null;
    return JSON.parse(data) as T;
}

/**
 * 删除缓存
 * @param {string} key - 缓存键
 */
export async function delCache(...keys: string[]): Promise<void> {
    const client = await redis();
    if (keys.length > 0) {
        await client.del(keys);
    }
}

/**
 * 批量删除缓存（支持通配符）
 * @param {string} pattern - 匹配模式，如 "user:*"
 */
export async function delCachePattern(pattern: string): Promise<void> {
    const client = await redis();
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
        await client.del(keys);
    }
}

/**
 * 获取或设置缓存（Cache-Aside模式）
 * @param {string} key - 缓存键
 * @param {Function} factory - 数据获取函数
 * @param {number} ttl - 过期时间（秒）
 * @returns {any} 缓存值或工厂函数返回值
 */

export async function getOrSet<T>(
    key: string,
    factory: () => T | Promise<T>,
    ttl = DEFAULT_TTL
): Promise<T | null> {
    const client = await redis();
    const cached = await client.get(key);

    if (cached === NULL_PLACEHOLDER) {
        return null;
    }

    if (cached) {
        return JSON.parse(cached) as T;
    }
    // 数据库查询逻辑
    const value = await factory();

    // 缓存空值，防止缓存穿透
    if (value === null || value === undefined) {
        await client.setEx(key, NULL_TTL, NULL_PLACEHOLDER);
        return null;
    }

    await client.setEx(key, ttl, JSON.stringify(value));
    return value;
}

/**
 * 获取或设置缓存（带分布式锁，防止缓存击穿）
 * @param {string} key - 缓存键
 * @param {Function} factory - 数据获取函数
 * @param {number} ttl - 过期时间（秒）
 * @returns {any} 缓存值或工厂函数返回值
 */
export async function getOrSetWithLock<T>(
    key: string,
    factory: () => T | Promise<T>,
    ttl = DEFAULT_TTL
): Promise<T | null> {
    const client = await redis();
    const cached = await client.get(key);

    if (cached === NULL_PLACEHOLDER) {
        return null;
    }

    if (cached) {
        return JSON.parse(cached) as T;
    }

    const lockKey = `lock:${key}`;
    const lockValue = Date.now().toString();

    // 尝试获取分布式锁
    const acquired = await client.set(lockKey, lockValue, {
        EX: 10,
        NX: true,
    });

    if (!acquired) {
        // 未获取到锁，等待后重试
        await new Promise((resolve) => setTimeout(resolve, 100));
        return getOrSetWithLock(key, factory, ttl);
    }

    try {
        // 双重检查
        const doubleCheck = await client.get(key);
        if (doubleCheck) {
            return JSON.parse(doubleCheck) as T;
        }

        const value = await factory();

        if (value === null || value === undefined) {
            await client.setEx(key, NULL_TTL, NULL_PLACEHOLDER);
            return null;
        }

        await client.setEx(key, ttl, JSON.stringify(value));
        return value;
    } finally {
        // 释放锁（使用Lua保证原子性）
        const script = `
      if redis.call('get', KEYS[1]) == ARGV[1] then
        return redis.call('del', KEYS[1])
      else
        return 0
      end
    `;
        await client.eval(script, {
            keys: [lockKey],
            arguments: [lockValue],
        });
    }
}

/**
 * 设置缓存（带随机偏移，防止缓存雪崩）
 * @param {string} key - 缓存键
 * @param {any} value - 缓存值
 * @param {number} ttl - 基础过期时间（秒）
 */
export async function setCacheWithJitter<T>(
    key: string,
    value: T,
    ttl = DEFAULT_TTL
): Promise<void> {
    const client = await redis();
    const jitter = Math.floor(Math.random() * 60); // 0-60秒随机偏移
    const finalTtl = ttl + jitter;
    await client.setEx(key, finalTtl, JSON.stringify(value));
}

/**
 * 设置哈希缓存
 * @param {string} key - 缓存键
 * @param {Object} obj - 对象数据
 * @param {number} ttl - 过期时间（秒）
 */
export async function setHashCache(
    key: string,
    obj: Record<string, string | number>,
    ttl = DEFAULT_TTL
): Promise<void> {
    const client = await redis();
    await client.hSet(key, obj);
    await client.expire(key, ttl);
}

/**
 * 获取哈希缓存
 * @param {string} key - 缓存键
 * @returns {Object|null} 哈希对象或null
 */
export async function getHashCache(
    key: string
): Promise<Record<string, string> | null> {
    const client = await redis();
    const data = await client.hGetAll(key);
    if (Object.keys(data).length === 0) return null;
    return data;
}

/**
 * 检查缓存是否存在
 * @param {string} key - 缓存键
 * @returns {boolean}
 */
export async function existsCache(key: string): Promise<boolean> {
    const client = await redis();
    const result = await client.exists(key);
    return result === 1;
}

/**
 * 获取缓存剩余过期时间
 * @param {string} key - 缓存键
 * @returns {number} 剩余秒数，-1表示永不过期，-2表示不存在
 */
export async function getCacheTTL(key: string): Promise<number> {
    const client = await redis();
    return await client.ttl(key);
}

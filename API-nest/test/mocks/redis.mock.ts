/**
 * 内存版 Redis 客户端 mock（e2e 测试用）
 *
 * 覆盖 src/config/redis_config.js 的 getClient，
 * 提供 get/setEx/keys/del/hGetAll/hSet 的内存实现，
 * 让缓存拦截器与健康检查在无 Redis 环境下可测。
 */

export function createRedisClientMock() {
    const store = new Map<string, string>();
    const hashes = new Map<string, Record<string, string>>();

    const wildcardToRegExp = (pattern: string): RegExp => {
        const escaped = pattern
            .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
            .replace(/\*/g, ".*");
        return new RegExp(`^${escaped}$`);
    };

    return {
        isReady: true,
        __store: store,
        get: jest.fn(async (key: string) => store.get(key) ?? null),
        setEx: jest.fn(async (key: string, _ttl: number, value: string) => {
            store.set(key, value);
            return "OK";
        }),
        keys: jest.fn(async (pattern: string) => {
            const re = wildcardToRegExp(pattern);
            return [...store.keys()].filter((k) => re.test(k));
        }),
        del: jest.fn(async (keys: string | string[]) => {
            const list = Array.isArray(keys) ? keys : [keys];
            list.forEach((k) => store.delete(k));
            return list.length;
        }),
        hGetAll: jest.fn(async (key: string) => ({ ...(hashes.get(key) ?? {}) })),
        hSet: jest.fn(async (key: string, value: Record<string, string>) => {
            hashes.set(key, { ...(hashes.get(key) ?? {}), ...value });
            return 1;
        }),
        quit: jest.fn(async () => "OK"),
    };
}

export type RedisClientMock = ReturnType<typeof createRedisClientMock>;

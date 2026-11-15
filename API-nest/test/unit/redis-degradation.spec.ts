/**
 * Redis 不可用时的降级行为（等价于旧版「Redis 挂掉请求仍可用」）
 *
 * 注意：这里 mock 的是 redis 客户端库本身，让 connect() 直接拒绝，
 * 验证 RedisCacheStore 的所有操作都不抛错（视为缓存未命中）。
 */
const failingClient = {
    isReady: false,
    get: jest.fn(async () => {
        throw new Error("ECONNREFUSED");
    }),
    set: jest.fn(async () => {
        throw new Error("ECONNREFUSED");
    }),
    setEx: jest.fn(async () => {
        throw new Error("ECONNREFUSED");
    }),
    del: jest.fn(async () => {
        throw new Error("ECONNREFUSED");
    }),
    keys: jest.fn(async () => {
        throw new Error("ECONNREFUSED");
    }),
    connect: jest.fn(async () => {
        throw new Error("ECONNREFUSED");
    }),
    on: jest.fn(),
};

jest.mock("redis", () => ({
    createClient: () => failingClient,
}));

import { RedisCacheStore } from "../../src/common/redis-cache.store.js";

describe("RedisCacheStore 降级", () => {
    const store = new RedisCacheStore();

    it("读失败 → 视为未命中（返回 undefined，不抛错）", async () => {
        await expect(store.get("k")).resolves.toBeUndefined();
    });

    it("写失败 → 不抛错，不影响本次响应", async () => {
        await expect(store.set("k", { a: 1 }, 60_000)).resolves.toEqual({ a: 1 });
    });

    it("删除 / 按 pattern 清理失败 → 不抛错", async () => {
        await expect(store.del("k")).resolves.toBeUndefined();
        await expect(store.delPatterns(["api:*"])).resolves.toBeUndefined();
        await expect(store.keys()).resolves.toEqual([]);
    });
});

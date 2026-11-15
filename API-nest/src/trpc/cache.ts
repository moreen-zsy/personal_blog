/**
 * tRPC 查询缓存失效工具
 *
 * 查询缓存的 key 统一为 trpc:<path>:<input>，
 * 写操作完成后按前缀清理，避免读到过期数据。
 */
import { delCachePattern } from "../utils/cache.js";

export async function invalidateTRPCCache(
    ...patterns: string[]
): Promise<void> {
    await Promise.all(
        patterns.map((pattern) => delCachePattern(pattern).catch(() => {}))
    );
}

/** 文章写操作后清理所有文章查询缓存 */
export function invalidateArticleCache(): Promise<void> {
    return invalidateTRPCCache("trpc:article.*");
}

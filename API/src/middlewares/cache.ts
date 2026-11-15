/**
 * Express 缓存中间件
 * 自动缓存http响应体。
 */

import { NextFunction, Request, Response } from "express";
import { getClient } from "../config/redis_config.js";
import logger from "../utils/logger.js";

/** 缓存键生成函数类型 */
type KeyGenerator = (request: Request) => string;

/** 多缓存键生成函数类型（用于 clearCache），总是返回 string[] */
type KeyListGenerator = (request: Request) => string[];

/**
 * 响应缓存中间件
 * @param ttl 缓存有效期（秒）
 * @param keyGenerator 自定义缓存键生成器函数
 * @param options.skip 命中时跳过缓存（例如登录用户需要读取自己的点赞状态）
 */
export function cacheResponse(
    ttl = 60,
    keyGenerator?: KeyGenerator,
    options: { skip?: (req: Request) => boolean } = {}
) {
    return async (req: Request, res: Response, next: NextFunction) => {
        if (options.skip?.(req)) return next();

        const client = await getClient();

        //生成缓存键
        const cacheKey = keyGenerator
            ? keyGenerator(req)
            : `api:${req.method}:${req.originalUrl}`;

        try {
            //获取缓存
            const cached = await client.get(cacheKey);
            //如果缓存命中， 说明数据库没有更新过
            if (cached) {
                logger.info(`[Cache Middleware]命中： ${cacheKey}`);
                return res.json(JSON.parse(cached));
            }
            //如果没有命中，劫持res.json来缓存响应。
            const originalJson = res.json.bind(res);

            res.json = (data) => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    client
                        .setEx(
                            cacheKey,
                            ttl,
                            JSON.stringify(data, (_key, value) =>
                                typeof value === "bigint" ? value.toString() : value
                            )
                        )
                        .catch((err) => console.error("缓存写入失败:", err));
                }
                return originalJson(data);
            };
            next();
        } catch (error) {
            logger.error("缓存中间件错误：", error);
        }
    };
}
/**
 * 清除指定模式的缓存。pattern 可以是：
 * - 单个字符串（精确 key 或通配 pattern）
 * - 生成一个 key 或多个 key 的函数
 * - 上述的任意组合数组
 */
export function clearCache(
    pattern: string | KeyListGenerator | (string | KeyListGenerator)[]
) {
    return async (req: Request, res: Response, next: NextFunction) => {
        const client = await getClient();

        // 先执行原请求
        const originalJson = res.json.bind(res);
        res.json = (data) => {
            try {
                const patterns = Array.isArray(pattern) ? pattern : [pattern];
                // 规整为纯 string[]：函数返回的数组展开进来
                const resolved: string[] = [];
                for (const p of patterns) {
                    if (typeof p === "function") {
                        resolved.push(...p(req));
                    } else {
                        resolved.push(p);
                    }
                }

                // 并行删除所有匹配的缓存（异步执行，不阻塞响应）
                Promise.all(
                    resolved.map((cachePattern) =>
                        client
                            .keys(cachePattern)
                            .then((keys) =>
                                keys.length > 0 ? client.del(keys) : null
                            )
                    )
                )
                    .then(() => {
                        console.log(
                            `[Cache Middleware] 清除缓存: ${resolved.join(", ")}`
                        );
                    })
                    .catch((err) => console.error("清除缓存失败:", err));
            } catch (err) {
                console.error("清除缓存失败:", err);
            }
            return originalJson(data);
        };

        next();
    };
}

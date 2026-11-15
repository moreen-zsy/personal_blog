/**
 * 自定义redis配置，添加redis 重试，兜底
 *
 * NestJS 侧统一通过 RedisModule 注入客户端（见 src/common/redis.module.ts），
 * getClient() 保留为基础设施级入口：引导自检、健康检查与 RedisCacheStore 使用，
 * 便于测试以 jest.mock 替换。
 */
import { createClient } from "redis";
import logger from "../utils/logger.js";
const REDIS_HOST = process.env.REDIS_HOST || "127.0.0.1";
const REDIS_PORT = Number(process.env.REDIS_PORT) || 6380;
const REDIS_PASSWORD = process.env.REDIS_PASSWORD || "";
const REDIS_DATABASE = parseInt(process.env.REDIS_DATABASE ?? "0");
// 拿取返回值类型泛型工具， typeof 获取函数体类型。
let client: ReturnType<typeof createClient> | null = null;
// 使用 URL 连接串，node-redis 会正确处理认证与 RESP 协议协商（避免 NOAUTH HELLO）
export const getClient = async () => {
  if (client && client.isReady) {
    return client;
  }
  client = createClient({
    url: `redis://${REDIS_HOST}:${REDIS_PORT}/${REDIS_DATABASE}`,
    password: REDIS_PASSWORD,
    socket: {
      connectTimeout: 5000, // 5秒超时。
      keepAlive: true,
      reconnectStrategy: (retries) => {
        if (retries > 10) {
          logger.error("redis 重连次数过多， 超过十次。");
        }
        return Math.min(retries * 50, 500);
      },
    },
  });
  client.on("connect", () => {
    logger.info("Redis连接中...");
  });
  client.on("ready", () => {
    logger.info("Redis连接成功！");
  });
  // 后台重连失败不能让进程崩溃，错误交给 node-redis 重连策略处理
  client.on("error", (err) => {
    logger.error("Redis 连接异常:", err);
  });
  await client.connect();
  return client;
};

/** 当前已建立的客户端（未连接时为 null） */
export const peekClient = () => client;

export async function closeRedis() {
  if (client) {
    await client.quit();
    client = null;
    logger.info("Redis 连接关闭！");
  }
}

import { Global, Module } from "@nestjs/common";
import { getClient } from "../config/redis_config.js";

/** 注入令牌：node-redis 客户端（类型为 createClient 的返回值） */
export const REDIS_CLIENT = Symbol("REDIS_CLIENT");

/**
 * Redis 模块（全局）
 *
 * 把旧版「每次调用 getClient()」改造为 NestJS 依赖注入：
 * 模块初始化时建立一次连接，业务侧通过 @Inject(REDIS_CLIENT) 复用。
 * 连接失败同样会让应用启动失败（与旧版启动自检语义一致）。
 */
@Global()
@Module({
    providers: [
        {
            provide: REDIS_CLIENT,
            useFactory: () => getClient(),
        },
    ],
    exports: [REDIS_CLIENT],
})
export class RedisModule {}

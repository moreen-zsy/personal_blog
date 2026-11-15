import { getClient } from "../../config/redis_config.js";
import { isReady } from "../../utils/isReady.js";
import { publicProcedure, router } from "../trpc.js";

export const healthRouter = router({
    /** 依赖服务健康检查（MySQL / Redis） */
    check: publicProcedure.query(async () => {
        const client = await getClient();
        const health = await client.hGetAll("health");

        if (Object.keys(health).length > 0) {
            return {
                isMysql: health.isMysql === "1",
                isRedis: health.isRedis === "1",
            };
        }

        const { isRedis, isMysql } = await isReady();
        return {
            isMysql: isMysql === 1,
            isRedis: isRedis === 1,
        };
    }),
});

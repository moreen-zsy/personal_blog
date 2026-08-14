import { getClient } from "../config/redis_config.js";
import db from "../models/index.cjs";

export const isReady = async () => {
    const client = await getClient();
    const isRedis = client.isReady ? 1 : 0;
    let isMysql;
    try {
        await db.sequelize.authenticate();
        isMysql = 1; // 数据库连接成功
        client.hSet("health", { isRedis, isMysql });
    } catch (error) {
        isMysql = 0; // 数据库连接失
        client.hSet("health", { isRedis, isMysql });
    }
    return { isRedis, isMysql };
};

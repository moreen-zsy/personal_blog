import { config } from "@dotenvx/dotenvx";
import path from "path";
import { fileURLToPath } from "url";
import { parseArgs } from "./utils/parseArgs.js";

// 必须在导入任何应用模块（app.js / redis_config.js / routes ...）之前先加载环境变量，
// 否则 ES Module 静态导入会先执行，导致 redis_config 等模块读到空的 process.env（NOAUTH 错误）。
const argv = process.argv.slice(2);
/** 将输入参数，转换为键值对。 */
const { options } = parseArgs(argv);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../..");
const envFile =
    options.env && options.env === "production"
        ? path.join(rootDir, ".env.production")
        : path.join(rootDir, ".env.development");

config({ path: envFile });

// 环境变量已注入，此时再动态加载应用及 Redis 模块（保证能读到 REDIS_PASSWORD）
const logger = (await import("./utils/logger.js")).default;
const app = (await import("./app.js")).default;
const { getClient } = await import("./config/redis_config.js");
const db = (await import("./models/index.cjs")).default;
const { sequelize } = db;

const PORT = process.env.PORT || 3000;
// 测试 redis 连接，连接成功后启动服务。
const client = await getClient();

sequelize
    .authenticate()
    .then(async () => {
        logger.info("数据库连接成功");
        // 初始化 Meilisearch 文章索引（幂等；Meilisearch 不可用时不阻断启动）
        const { ensureArticleIndex } =
            await import("./services/search.service.js");
        await ensureArticleIndex().catch((err) =>
            logger.error("Meilisearch 索引初始化异常:", err)
        );
        app.listen(PORT, () => {
            logger.info(`当前应用环境为: ${process.env.NODE_ENV}`);
            logger.info(`Server running on port ${PORT}`);
            logger.info(`http://localhost:${PORT}`);
        });
    })
    .catch((err: Error) => {
        console.error(
            "Database connection failed[数据库连接失败docker?是否重启]:",
            err
        );
        process.exit(1);
    });


    
    
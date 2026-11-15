import "./env.js";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { configureApp } from "./app.setup.js";
import { AppModule } from "./app.module.js";
import { appRouter, createContext } from "./trpc/index.js";
import db from "./models/index.cjs";
import { ensureArticleIndex } from "./services/search.service.js";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  configureApp(app);

  // tRPC 路由（保留旧路由层：POST /trpc/<router>.<procedure>）
  app.use(
    "/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  // Redis 连接由 RedisModule 在启动时建立（失败即启动失败，与旧版自检一致）
  Logger.log("Redis 连接就绪", "Bootstrap");

  try {
    await db.sequelize.authenticate();
    Logger.log("数据库连接成功", "Bootstrap");
  } catch (err) {
    Logger.error(
      "Database connection failed[数据库连接失败docker?是否重启]",
      err instanceof Error ? err.stack : String(err),
      "Bootstrap"
    );
    process.exit(1);
  }

  await ensureArticleIndex().catch((err) => Logger.error("Meilisearch 索引初始化异常:", err, "Bootstrap"));

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port);
  Logger.log(`Server running on port ${port}`, "Bootstrap");
  Logger.log(`http://localhost:${port}`, "Bootstrap");
}

bootstrap();

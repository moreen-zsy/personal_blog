import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { errorHandler } from "./middlewares/error.js";
import routes from "./routes/index.js";
import { appRouter } from "./trpc/routers/index.js";
import { createContext } from "./trpc/context.js";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
console.info("🚀 ~ __filename:", __filename);
const __dirname = path.dirname(__filename);
console.info("🚀 ~ __dirname:", __dirname);

const app = express();

// 生产环境位于宿主机 nginx / 容器 nginx 之后，
// 信任内网代理转发，保证 req.ip、req.protocol 取到真实客户端而不是 nginx 地址。
app.set("trust proxy", "loopback, linklocal, uniquelocal");

// BIGINT 主键在 JSON 中统一转为字符串，避免 JSON.stringify 抛错
app.set("json replacer", (_key: string, value: unknown) =>
  typeof value === "bigint" ? value.toString() : value
);

// Swagger 文档（swagger.json 由 `bun run swagger` 生成；未配置时跳过，不阻断启动）
let swaggerDocument: { default: object } = { default: {} };
try {
  swaggerDocument = await import(path.join(__dirname, "../swagger.json"), {
    with: { type: "json" },
  });
} catch {
  console.warn("[swagger] swagger.json 未生成，/api-docs 不可用");
}
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument.default));

// 安全中间件
app.use(helmet());
app.use(cors());

// 解析中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 日志 & 压缩
app.use(compression());
app.use(morgan("dev"));

// 全局缓存策略中间件
//  - API 接口：默认 no-cache（每次都要向服务器验证，避免缓存过期导致数据不更新）
//  - 静态资源(/uploads)：允许浏览器缓存 1 小时
app.use((req, res, next) => {
  if (req.path.startsWith("/uploads")) {
    res.set("Cache-Control", "public, max-age=3600");
    res.set("Expires", new Date(Date.now() + 3600_000).toUTCString());
  } else if (req.path.startsWith("/api") || req.path.startsWith("/trpc")) {
    res.set("Cache-Control", "no-cache");
  }
  next();
});

// 静态资源
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// tRPC 路由（新路由层）：POST /trpc/<router>.<procedure>
// 示例：POST /trpc/auth.login、GET /trpc/article.published?input=...
app.use(
  "/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext,
  })
);

// 旧版 REST 路由：保留以兼容尚未迁移的前端（已标记 deprecated，迁移完成后可移除）
app.use("/api", routes);

// 404
app.use((_req, res) => {
  res.status(404).json({ code: 404, message: "接口不存在" });
});

// 全局错误处理
app.use(errorHandler);

export default app;

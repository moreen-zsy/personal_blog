import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import { errorHandler } from "./middlewares/error.js";
import routes from "./routes/index.js";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
console.info("🚀 ~ __filename:", __filename);
const __dirname = path.dirname(__filename);
console.info("🚀 ~ __dirname:", __dirname);

const app = express();

// Swagger 文档
const swaggerDocument = await import(path.join(__dirname, "../swagger.json"), {
  assert: { type: "json" },
});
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
  } else if (req.path.startsWith("/api")) {
    res.set("Cache-Control", "no-cache");
  }
  next();
});

// 静态资源
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// API 路由
app.use("/api", routes);

// 404
app.use((_req, res) => {
  res.status(404).json({ code: 404, message: "接口不存在" });
});

// 全局错误处理
app.use(errorHandler);

export default app;

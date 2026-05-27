import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import { errorHandler } from "./middlewares/error.js";
import routes from "./routes/index.js";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// 安全中间件
app.use(helmet());
app.use(cors());

// 解析中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 日志 & 压缩
app.use(compression());
app.use(morgan("dev"));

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

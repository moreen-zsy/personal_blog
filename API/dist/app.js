import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import { errorHandler } from "./middlewares/error.js";
import routes from "./routes/index.js";
const app = express();
// 安全中间件
app.use(helmet());
app.use(cors());
// 解析中间件
app.use(express.json()); // 如果没有json(), req.body默认是undefined,无法解析的
app.use(express.urlencoded({ extended: true }));
//解析 `Content-Type: application/x-www-form-urlencoded` 的请求体
// （传统 HTML 表单提交格式）。
//日志 & 压缩
app.use(compression());
// 请求日志添加成功
app.use(morgan("dev"));
// 路由
app.use(routes);
// 健康检查
//404 全局错误处理， 统一收拢所有错误
app.use(errorHandler);
export default app;

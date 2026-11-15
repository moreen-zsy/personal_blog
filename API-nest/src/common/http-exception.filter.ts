import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    NotFoundException,
} from "@nestjs/common";
import createHttpError from "http-errors";
import logger from "../utils/logger.js";

/**
 * 全局异常过滤器
 *
 * 对齐旧版 errorHandler（API/src/middlewares/error.ts）：
 *   - http-errors        → { code: status, message, errorCode }
 *   - Nest HttpException → { code: status, message, errors? }
 *   - 其他未处理异常       → 500 { code: 500, message: "服务器内部错误" }（不泄露堆栈）
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
    catch(exception: unknown, host: ArgumentsHost) {
        const res = host.switchToHttp().getResponse();

        // 业务层统一使用 http-errors 抛错（带自定义 errorCode）
        if (createHttpError.isHttpError(exception)) {
            const err = exception as createHttpError.HttpError & {
                code?: string;
            };
            return res.status(err.status).json({
                code: err.status,
                message: err.message,
                errorCode: err.code,
            });
        }

        if (exception instanceof HttpException) {
            const status = exception.getStatus();
            const body = exception.getResponse();

            if (typeof body === "string") {
                return res.status(status).json({ code: status, message: body });
            }

            const b = body as {
                message?: unknown;
                errors?: unknown;
                errorCode?: unknown;
            };
            let message: unknown = b.message ?? "请求失败";

            // 路由未命中的 404 与旧版 Express 404 兜底保持一致
            if (
                exception instanceof NotFoundException &&
                typeof message === "string" &&
                message.startsWith("Cannot ")
            ) {
                message = "接口不存在";
            }

            return res.status(status).json({
                code: status,
                message,
                ...(b.errors !== undefined ? { errors: b.errors } : {}),
                ...(b.errorCode !== undefined ? { errorCode: b.errorCode } : {}),
            });
        }

        logger.error("Unhandled error:", exception as Error);
        return res.status(500).json({ code: 500, message: "服务器内部错误" });
    }
}

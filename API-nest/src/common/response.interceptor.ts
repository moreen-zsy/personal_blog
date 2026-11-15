import {
    CallHandler,
    ExecutionContext,
    Injectable,
    NestInterceptor,
} from "@nestjs/common";
import { Observable, map } from "rxjs";
import {
    CreatedResult,
    NoContentResult,
    OkResult,
    PageResult,
} from "./response.js";

/**
 * 统一响应拦截器
 *
 * 把控制器返回的封装对象转换成旧版 API 的 JSON 契约，
 * 保证前端（UI / FlatUI）零适配：
 *   { code: 0, message, data?, pagination? }
 */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
    intercept(
        context: ExecutionContext,
        next: CallHandler
    ): Observable<unknown> {
        const res = context.switchToHttp().getResponse();

        return next.handle().pipe(
            map((value: unknown) => {
                if (value instanceof PageResult) {
                    res.status(200);
                    return {
                        code: 0,
                        message: "success",
                        data: value.rows,
                        pagination: {
                            page: value.page,
                            pageSize: value.pageSize,
                            total: value.total,
                        },
                    };
                }
                if (value instanceof CreatedResult) {
                    res.status(201);
                    return {
                        code: 0,
                        message: value.message,
                        data: value.data,
                    };
                }
                if (value instanceof NoContentResult) {
                    res.status(204);
                    return { code: 0, message: value.message };
                }
                if (value instanceof OkResult) {
                    res.status(200);
                    return {
                        code: 0,
                        message: value.message,
                        data: value.data,
                    };
                }
                // 未显式封装的返回值兜底为 ok
                res.status(200);
                return { code: 0, message: "success", data: value };
            })
        );
    }
}

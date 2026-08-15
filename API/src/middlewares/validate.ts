/**
 * 基于 zod 的请求校验中间件
 *
 * 用法：
 *   router.post("/", validate({ body: createArticleSchema }), controller.create);
 *   router.get("/:id", validate({ params: idParamSchema }), controller.detail);
 *   router.get("/", validate({ query: paginationQuerySchema }), controller.list);
 *
 * 校验通过时：
 *   - 解析结果统一挂到 `req.valid.body / req.valid.query / req.valid.params`
 *   - 同时将 body 写回 `req.body`（body 可写；query/params 在 Express 5 中为只读，不改写）
 * 校验失败：返回 400，包含字段级错误信息。
 */
import { NextFunction, Request, Response } from "express";
import { z } from "zod";

/**
 * 扩展 Express 的 Request 类型，暴露 zod 校验后的结果
 */
/* eslint-disable @typescript-eslint/no-namespace */
declare global {
    namespace Express {
        interface Request {
            valid?: {
                body?: any;
                query?: any;
                params?: any;
            };
        }
    }
}
/* eslint-enable @typescript-eslint/no-namespace */

/** 校验规则：可选校验 body / query / params */
export type ValidationRules = {
    body?: z.ZodType;
    query?: z.ZodType;
    params?: z.ZodType;
};

/** 校验失败时的自定义错误响应 */
interface ValidationErrorResponse {
    code: number;
    message: string;
    errors?: Array<{ field: string; message: string }>;
}

/**
 * 将 zod 错误扁平化为友好的字段错误列表
 */
function flattenZodError(error: z.ZodError): Array<{
    field: string;
    message: string;
}> {
    return error.issues.map((issue) => ({
        field: issue.path.join(".") || (issue as any).code || "value",
        message: issue.message,
    }));
}

/**
 * 校验中间件工厂
 * @param rules 校验规则
 * @returns Express 中间件
 */
export function validate(rules: ValidationRules) {
    return (req: Request, res: Response, next: NextFunction) => {
        const errors: Array<{ field: string; message: string }> = [];
        const valid = req.valid || (req.valid = {});

        // 校验 query
        if (rules.query) {
            const parsed = rules.query.safeParse(req.query);
            if (!parsed.success) {
                errors.push(...flattenZodError(parsed.error));
            } else {
                valid.query = parsed.data;
            }
        }

        // 校验 params
        if (rules.params) {
            const parsed = rules.params.safeParse(req.params);
            if (!parsed.success) {
                errors.push(...flattenZodError(parsed.error));
            } else {
                valid.params = parsed.data;
            }
        }

        // 校验 body
        if (rules.body) {
            const parsed = rules.body.safeParse(req.body);
            if (!parsed.success) {
                errors.push(...flattenZodError(parsed.error));
            } else {
                valid.body = parsed.data;
                req.body = parsed.data as any; // body 可写，直接写回
            }
        }

        if (errors.length > 0) {
            res.status(400).json({
                code: 400,
                message: "参数校验失败",
                errors,
            } as ValidationErrorResponse);
            return;
        }

        next();
    };
}

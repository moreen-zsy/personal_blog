/**
 * tRPC 请求上下文
 *
 * 每个请求进入 tRPC 时都会执行一次 createContext：
 *  - 解析 Authorization: Bearer <token>
 *  - 暴露真实 IP 与 User-Agent，供业务层记录（如评论、登录日志）
 *
 * 注意：这里不抛错。token 缺失/失效只记录状态，
 * 由后续的 protectedProcedure / adminProcedure 决定是否拦截，
 * 这样公开接口在携带坏 token 时依然可以访问。
 */
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

export interface AuthUser {
    id: number;
    username: string;
    role: number;
}

export type AuthError = "none" | "missing" | "invalid";

/**
 * 只声明 tRPC 上下文真正用到的结构，不直接使用 Express 的 Request/Response。
 *
 * 原因：Express 的类型内部引用了 ParamsDictionary、ParsedQs 等未从包入口
 * 导出的类型。一旦它们进入 tRPC 的 procedure 类型，声明生成（.d.ts）会报
 * TS2883（类型不可命名），前端也无法从生成物里拿到稳定的类型。
 */
export interface RequestLike {
    headers: {
        authorization?: string;
        "user-agent"?: string;
        [key: string]: string | string[] | undefined;
    };
    ip?: string;
    socket: { remoteAddress?: string };
}

export interface ResponseLike {
    statusCode: number;
    setHeader(name: string, value: string | number | readonly string[]): unknown;
}

export interface Context {
    req: RequestLike;
    res: ResponseLike;
    user: AuthUser | null;
    authError: AuthError;
    ip: string;
    userAgent: string;
}

export function createContext({
    req,
    res,
}: CreateExpressContextOptions): Context {
    const authHeader = req.headers.authorization;
    let user: AuthUser | null = null;
    let authError: AuthError = "missing";

    if (authHeader?.startsWith("Bearer ")) {
        try {
            const decoded = jwt.verify(
                authHeader.substring(7),
                JWT_SECRET
            ) as AuthUser;
            user = {
                id: decoded.id,
                username: decoded.username,
                role: decoded.role,
            };
            authError = "none";
        } catch {
            authError = "invalid";
        }
    } else if (authHeader) {
        // 有 Authorization 头但不是 Bearer 格式
        authError = "invalid";
    }

    return {
        req,
        res,
        user,
        authError,
        ip: req.ip || req.socket.remoteAddress || "",
        userAgent: req.headers["user-agent"] || "",
    };
}

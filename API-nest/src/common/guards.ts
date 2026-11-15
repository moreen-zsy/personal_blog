import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
    UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import jwt from "jsonwebtoken";
import { ROLE } from "../config/constants.js";
import {
    IS_PUBLIC_KEY,
    OPTIONAL_AUTH_KEY,
    ROLES_KEY,
} from "./decorators.js";
import type { AuthUser } from "./types.js";

/** 惰性读取 secret，保证 env 引导（src/env.ts）先行完成 */
const getJwtSecret = () => process.env.JWT_SECRET || "your-secret-key";

/**
 * 登录守卫（全局生效）
 *
 * 对齐旧版 authenticate / optionalAuth 中间件（API/src/middlewares/auth.ts）：
 *   - @Public()      跳过校验
 *   - @OptionalAuth() 解析 token 但不拦截（登录用户带出 req.user）
 *   - 其余接口       缺 token → 401 "请先登录"；token 失效 → 401 "登录已过期"
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const isPublic = this.reflector.getAllAndOverride<boolean>(
            IS_PUBLIC_KEY,
            [context.getHandler(), context.getClass()]
        );
        const optional = this.reflector.getAllAndOverride<boolean>(
            OPTIONAL_AUTH_KEY,
            [context.getHandler(), context.getClass()]
        );

        const req = context.switchToHttp().getRequest();
        const authHeader: string | undefined = req.headers.authorization;
        const token = authHeader?.startsWith("Bearer ")
            ? authHeader.substring(7)
            : null;

        if (!token) {
            if (isPublic || optional) return true;
            throw new UnauthorizedException("请先登录");
        }

        try {
            const decoded = jwt.verify(token, getJwtSecret()) as AuthUser;
            req.user = {
                id: decoded.id,
                username: decoded.username,
                role: decoded.role,
            };
        } catch {
            if (isPublic || optional) return true;
            throw new UnauthorizedException("登录已过期");
        }

        return true;
    }
}

/**
 * 角色守卫（配合 @Roles 使用，等价于旧版 requireAdmin 中间件）
 */
@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const roles = this.reflector.getAllAndOverride<number[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (!roles || roles.length === 0) return true;

        const req = context.switchToHttp().getRequest();
        const user = req.user as AuthUser | undefined;
        if (!user || !roles.includes(user.role)) {
            throw new ForbiddenException("需要管理员权限");
        }
        return true;
    }
}

/** 便捷常量：管理员角色（旧版 requireAdmin） */
export const ADMIN = ROLE.ADMIN;

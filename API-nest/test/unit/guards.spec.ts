import {
    ForbiddenException,
    UnauthorizedException,
} from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import jwt from "jsonwebtoken";
import { OptionalAuth, Public, Roles } from "../../src/common/decorators.js";
import { JwtAuthGuard, RolesGuard } from "../../src/common/guards.js";
import { ROLE } from "../../src/config/constants.js";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

/** 带装饰器元数据的假控制器 */
class TestController {
    @Public()
    publicRoute() {}

    @OptionalAuth()
    optionalRoute() {}

    @Roles(ROLE.ADMIN)
    adminRoute() {}

    plainRoute() {}
}

function ctxOf(
    handler: () => void,
    req: Record<string, unknown>
): ExecutionContext {
    return {
        getHandler: () => handler,
        getClass: () => TestController,
        switchToHttp: () => ({ getRequest: () => req }),
    } as unknown as ExecutionContext;
}

const token = (payload: object, secret = JWT_SECRET) =>
    jwt.sign(payload, secret, { expiresIn: "1h" });

describe("JwtAuthGuard", () => {
    const reflector = new Reflector();
    const guard = new JwtAuthGuard(reflector);

    it("缺少 token → 401 请先登录", () => {
        expect(() =>
            guard.canActivate(
                ctxOf(TestController.prototype.plainRoute, {
                    headers: {},
                })
            )
        ).toThrow(new UnauthorizedException("请先登录"));
    });

    it("无效 token → 401 登录已过期", () => {
        expect(() =>
            guard.canActivate(
                ctxOf(TestController.prototype.plainRoute, {
                    headers: { authorization: "Bearer bad.token.here" },
                })
            )
        ).toThrow(new UnauthorizedException("登录已过期"));
    });

    it("有效 token → 解析出 req.user 并放行", () => {
        const req: {
            headers: Record<string, string>;
            user?: unknown;
        } = {
            headers: {
                authorization: `Bearer ${token({ id: 7, username: "u", role: 1 })}`,
            },
        };
        expect(
            guard.canActivate(ctxOf(TestController.prototype.plainRoute, req))
        ).toBe(true);
        expect(req.user).toEqual({ id: 7, username: "u", role: 1 });
    });

    it("@Public() 无 token 直接放行", () => {
        expect(
            guard.canActivate(
                ctxOf(TestController.prototype.publicRoute, {
                    headers: {},
                })
            )
        ).toBe(true);
    });

    it("@OptionalAuth() 无 token 放行，有效 token 带出 req.user", () => {
        const req: {
            headers: Record<string, string>;
            user?: unknown;
        } = {
            headers: {
                authorization: `Bearer ${token({ id: 3, username: "a", role: 0 })}`,
            },
        };
        expect(
            guard.canActivate(ctxOf(TestController.prototype.optionalRoute, req))
        ).toBe(true);
        expect(req.user).toEqual({ id: 3, username: "a", role: 0 });

        expect(
            guard.canActivate(
                ctxOf(TestController.prototype.optionalRoute, {
                    headers: {},
                })
            )
        ).toBe(true);
    });
});

describe("RolesGuard", () => {
    const reflector = new Reflector();
    const guard = new RolesGuard(reflector);

    it("无 @Roles 元数据的接口放行", () => {
        expect(
            guard.canActivate(
                ctxOf(TestController.prototype.plainRoute, { headers: {} })
            )
        ).toBe(true);
    });

    it("@Roles(ADMIN)：非管理员 → 403 需要管理员权限", () => {
        const req = { headers: {}, user: { id: 1, username: "u", role: ROLE.USER } };
        expect(() =>
            guard.canActivate(ctxOf(TestController.prototype.adminRoute, req))
        ).toThrow(new ForbiddenException("需要管理员权限"));
    });

    it("@Roles(ADMIN)：管理员放行", () => {
        const req = {
            headers: {},
            user: { id: 1, username: "u", role: ROLE.ADMIN },
        };
        expect(
            guard.canActivate(ctxOf(TestController.prototype.adminRoute, req))
        ).toBe(true);
    });

    it("@Roles(ADMIN)：未登录 → 403", () => {
        expect(() =>
            guard.canActivate(
                ctxOf(TestController.prototype.adminRoute, { headers: {} })
            )
        ).toThrow(new ForbiddenException("需要管理员权限"));
    });
});

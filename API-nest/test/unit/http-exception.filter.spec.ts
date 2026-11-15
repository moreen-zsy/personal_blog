import {
    BadRequestException,
    HttpException,
    NotFoundException,
} from "@nestjs/common";
import type { ArgumentsHost } from "@nestjs/common";
import createHttpError from "http-errors";
import { HttpExceptionFilter } from "../../src/common/http-exception.filter.js";

function hostWith(res: {
    status: jest.Mock;
    json: jest.Mock;
}): ArgumentsHost {
    return {
        switchToHttp: () => ({ getResponse: () => res }),
    } as unknown as ArgumentsHost;
}

const makeRes = () => ({
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
});

describe("HttpExceptionFilter", () => {
    const filter = new HttpExceptionFilter();

    it("http-errors → {code,message,errorCode}（对齐旧版 errorHandler）", () => {
        const res = makeRes();
        filter.catch(
            createHttpError(401, "用户名或密码错误", { code: "AUTH_FAILED" }),
            hostWith(res)
        );
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({
            code: 401,
            message: "用户名或密码错误",
            errorCode: "AUTH_FAILED",
        });
    });

    it("Nest HttpException（对象体）→ {code,message,errors}", () => {
        const res = makeRes();
        filter.catch(
            new BadRequestException({
                message: "参数校验失败",
                errors: [{ field: "name", message: "必填" }],
            }),
            hostWith(res)
        );
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            code: 400,
            message: "参数校验失败",
            errors: [{ field: "name", message: "必填" }],
        });
    });

    it("Nest HttpException（字符串体）→ {code,message}", () => {
        const res = makeRes();
        filter.catch(
            new HttpException("ID 必须是整数", 400),
            hostWith(res)
        );
        expect(res.json).toHaveBeenCalledWith({
            code: 400,
            message: "ID 必须是整数",
        });
    });

    it("路由未命中 404 → message 为「接口不存在」（对齐旧版 404 兜底）", () => {
        const res = makeRes();
        filter.catch(
            new NotFoundException("Cannot GET /api/foo"),
            hostWith(res)
        );
        expect(res.json).toHaveBeenCalledWith({
            code: 404,
            message: "接口不存在",
        });
    });

    it("业务 NotFoundException 保留原 message", () => {
        const res = makeRes();
        filter.catch(new NotFoundException("用户不存在"), hostWith(res));
        expect(res.json).toHaveBeenCalledWith({
            code: 404,
            message: "用户不存在",
        });
    });

    it("未知异常 → 500 服务器内部错误（不泄露堆栈）", () => {
        const res = makeRes();
        filter.catch(new Error("boom secret"), hostWith(res));
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({
            code: 500,
            message: "服务器内部错误",
        });
    });
});

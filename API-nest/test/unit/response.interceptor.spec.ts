import type { CallHandler, ExecutionContext } from "@nestjs/common";
import { of } from "rxjs";
import { firstValueFrom } from "rxjs";
import {
    created,
    noContent,
    ok,
    page,
} from "../../src/common/response.js";
import { ResponseInterceptor } from "../../src/common/response.interceptor.js";

function contextWith(res: { status: jest.Mock }): ExecutionContext {
    return {
        switchToHttp: () => ({ getResponse: () => res }),
    } as unknown as ExecutionContext;
}

function handlerOf(value: unknown): CallHandler {
    return { handle: () => of(value) };
}

const run = async (value: unknown) => {
    const res = { status: jest.fn().mockReturnThis() };
    const interceptor = new ResponseInterceptor();
    const body = await firstValueFrom(
        interceptor.intercept(contextWith(res), handlerOf(value))
    );
    return { res, body };
};

describe("ResponseInterceptor", () => {
    it("ok() → 200 {code:0,message,data}", async () => {
        const { res, body } = await run(ok({ id: 1 }, "登录成功"));
        expect(res.status).toHaveBeenCalledWith(200);
        expect(body).toEqual({
            code: 0,
            message: "登录成功",
            data: { id: 1 },
        });
    });

    it("created() → 201 {code:0,message,data}", async () => {
        const { res, body } = await run(created({ id: 2 }, "注册成功"));
        expect(res.status).toHaveBeenCalledWith(201);
        expect(body).toEqual({
            code: 0,
            message: "注册成功",
            data: { id: 2 },
        });
    });

    it("page() → 200 {code:0,message,data,pagination}", async () => {
        const { res, body } = await run(page([{ id: 1 }], 2, 10, 35));
        expect(res.status).toHaveBeenCalledWith(200);
        expect(body).toEqual({
            code: 0,
            message: "success",
            data: [{ id: 1 }],
            pagination: { page: 2, pageSize: 10, total: 35 },
        });
    });

    it("noContent() → 204 {code:0,message}", async () => {
        const { res, body } = await run(noContent("删除成功"));
        expect(res.status).toHaveBeenCalledWith(204);
        expect(body).toEqual({ code: 0, message: "删除成功" });
    });

    it("未封装的返回值兜底为 ok（message 为 success）", async () => {
        const { body } = await run({ plain: true });
        expect(body).toEqual({
            code: 0,
            message: "success",
            data: { plain: true },
        });
    });
});

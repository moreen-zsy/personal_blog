import { BadRequestException } from "@nestjs/common";
import { z } from "zod";
import { ZodValidationPipe } from "../../src/common/zod-validation.pipe.js";

const schema = z.object({
    name: z.string().min(2),
    age: z.coerce.number().optional(),
});

const meta = { type: "body" } as never;

describe("ZodValidationPipe", () => {
    it("校验通过时返回解析后的数据（body 默认解析模式）", () => {
        const pipe = new ZodValidationPipe(schema);
        expect(pipe.transform({ name: "alice", age: "18" }, meta)).toEqual({
            name: "alice",
            age: 18,
        });
    });

    it("校验失败时抛出 400，且带字段级 errors（对齐旧版 validate 中间件）", () => {
        const pipe = new ZodValidationPipe(schema);
        try {
            pipe.transform({ name: "a" }, meta);
            fail("应当抛出 BadRequestException");
        } catch (err) {
            expect(err).toBeInstanceOf(BadRequestException);
            const body = (err as BadRequestException).getResponse() as {
                message: string;
                errors: Array<{ field: string; message: string }>;
            };
            expect(body.message).toBe("参数校验失败");
            expect(body.errors[0]).toMatchObject({ field: "name" });
            expect(typeof body.errors[0].message).toBe("string");
        }
    });

    it("未知字段被剥离（zod 解析结果）", () => {
        const pipe = new ZodValidationPipe(schema);
        expect(pipe.transform({ name: "alice", junk: 1 }, meta)).toEqual({
            name: "alice",
        });
    });

    it("transform:false 时仅校验、返回原始值（query/params 行为）", () => {
        const raw = { name: "alice", age: "18" };
        const pipe = new ZodValidationPipe(schema, { transform: false });
        expect(pipe.transform(raw, meta)).toBe(raw);
    });

    it("transform:false 时校验失败同样抛 400", () => {
        const pipe = new ZodValidationPipe(schema, { transform: false });
        expect(() => pipe.transform({ name: "" }, meta)).toThrow(
            BadRequestException
        );
    });
});

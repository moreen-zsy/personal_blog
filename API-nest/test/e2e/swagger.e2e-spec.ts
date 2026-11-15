import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { configureApp } from "../../src/app.setup.js";
import { AppModule } from "../../src/app.module.js";
import { createSwaggerDocument, SWAGGER_PATH } from "../../src/swagger.js";

jest.mock("../../src/config/redis_config.js", () => {
    const { createRedisClientMock } = require("../mocks/redis.mock");
    const client = createRedisClientMock();
    return { getClient: async () => client, closeRedis: async () => {}, __client: client };
});

jest.mock("../../src/models/index.cjs", () => ({
    sequelize: { authenticate: jest.fn().mockResolvedValue(true) },
    Sequelize: class {},
}));

describe("Swagger (e2e)", () => {
    let app: INestApplication;

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
        app = moduleRef.createNestApplication();
        configureApp(app);
        await app.init();
    });

    afterAll(async () => {
        await app.close();
    });

    it("文档包含全部领域路由，且带 Bearer 安全定义", () => {
        const doc = createSwaggerDocument(app);
        const paths = Object.keys(doc.paths);

        // 12 个领域模块的核心路由都在文档里
        expect(paths).toEqual(
            expect.arrayContaining([
                "/api/auth/login",
                "/api/articles/published",
                "/api/articles/slug/{slug}",
                "/api/articles/{id}",
                "/api/categories/tree",
                "/api/tags/cloud",
                "/api/comments/article/{articleId}",
                "/api/links/enabled",
                "/api/configs/site-info",
                "/api/uploads",
                "/api/search",
                "/api/mails/send",
                "/api/users",
                "/api/health",
            ])
        );

        expect(doc.components?.securitySchemes?.bearer).toMatchObject({
            type: "http",
            scheme: "bearer",
        });
        // 受保护接口标注了 Bearer 安全要求
        expect(doc.paths["/api/users"]?.get?.security).toEqual([{ bearer: [] }]);
        // 公开接口不标注
        expect(doc.paths["/api/health"]?.get?.security).toBeUndefined();
    });

    it("请求体由 zod schema 推导（required / 字段类型来自运行时校验真源）", () => {
        const doc = createSwaggerDocument(app);
        const body = doc.paths["/api/auth/login"]?.post?.requestBody as {
            content: { "application/json": { schema: Record<string, unknown> } };
        };

        const schema = body.content["application/json"].schema as {
            properties: Record<string, { type?: string }>;
            required?: string[];
        };
        expect(schema.properties.username).toMatchObject({ type: "string" });
        expect(schema.properties.password).toMatchObject({ type: "string" });
        expect(schema.required).toEqual(expect.arrayContaining(["username", "password"]));
    });

    it("GET /api-docs 返回 Swagger UI，且不再暴露未加注解的空白分组", async () => {
        await request(app.getHttpServer()).get(`/${SWAGGER_PATH}`).redirects(1).expect(200);

        const doc = createSwaggerDocument(app);
        // 每个 operation 都有 summary（注解齐全）
        const missing = Object.entries(doc.paths).flatMap(([path, item]) =>
            Object.entries(item as Record<string, { summary?: string }>)
                .filter(([, op]) => !op.summary)
                .map(([method]) => `${method.toUpperCase()} ${path}`)
        );
        expect(missing).toEqual([]);
    });
});

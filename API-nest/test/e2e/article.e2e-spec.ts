import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import jwt from "jsonwebtoken";
import request from "supertest";
import { configureApp } from "../../src/app.setup.js";
import { AppModule } from "../../src/app.module.js";
import { __resetCache } from "../mocks/nestjs-cache-manager.mock.js";
import { ArticleService } from "../../src/modules/article/article.service.js";

// 内存 Redis：让响应缓存（cacheResponse 等价物）在测试中真实生效
jest.mock("../../src/config/redis_config.js", () => {
  const { createRedisClientMock } = require("../mocks/redis.mock");
  const client = createRedisClientMock();
  return {
    getClient: async () => client,
    closeRedis: async () => {},
    __client: client,
  };
});

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

const articleServiceMock = {
  getList: jest.fn(),
  getPublishedList: jest.fn(),
  getById: jest.fn(),
  getBySlug: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  restore: jest.fn(),
  forceDelete: jest.fn(),
  like: jest.fn(),
  getArchive: jest.fn(),
  getStats: jest.fn(),
};

const token = jwt.sign({ id: 1, username: "u", role: 1 }, JWT_SECRET, {
  expiresIn: "1h",
});

const tick = () => new Promise((resolve) => setTimeout(resolve, 30));

describe("Article (e2e)", () => {
  let app: INestApplication;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let redisMock: any;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ArticleService)
      .useValue(articleServiceMock)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    redisMock = (
      jest.requireMock("../../src/config/redis_config.js") as {
        __client: never;
      }
    ).__client;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    redisMock.__store.clear();
    // 响应缓存是进程级的：清空以免用例间串缓存（健康检查用于验证回源分支）
    __resetCache();
  });

  it("GET /api/articles/published 返回分页响应包", async () => {
    articleServiceMock.getPublishedList.mockResolvedValue({
      rows: [{ id: 1, title: "hello" }],
      count: 1,
    });

    const res = await request(app.getHttpServer()).get("/api/articles/published?page=1&pageSize=10").expect(200);

    expect(res.body).toEqual({
      code: 0,
      message: "success",
      data: [{ id: 1, title: "hello" }],
      pagination: { page: 1, pageSize: 10, total: 1 },
    });
  });

  it("响应缓存生效：第二次请求命中缓存，不再调用服务", async () => {
    articleServiceMock.getPublishedList.mockResolvedValue({
      rows: [{ id: 2 }],
      count: 1,
    });

    await request(app.getHttpServer()).get("/api/articles/published").expect(200);
    await tick();

    const again = await request(app.getHttpServer()).get("/api/articles/published").expect(200);

    expect(articleServiceMock.getPublishedList).toHaveBeenCalledTimes(1);
    expect(again.body.data).toEqual([{ id: 2 }]);
  });

  it("删除文章后清除该篇详情与 slug 缓存（对齐旧版 clearCache pattern）", async () => {
    articleServiceMock.delete.mockResolvedValue(undefined);
    redisMock.__store.set("api:GET:/api/articles/5", '{"cached":true}');
    redisMock.__store.set("api:GET:/api/articles/slug:foo", '{"cached":true}');
    redisMock.__store.set("api:GET:/api/articles/6", '{"keep":true}');

    await request(app.getHttpServer()).delete("/api/articles/5").set("Authorization", `Bearer ${token}`).expect(200);
    await tick();

    expect(articleServiceMock.delete).toHaveBeenCalledWith(5n);
    expect(redisMock.__store.has("api:GET:/api/articles/5")).toBe(false);
    expect(redisMock.__store.has("api:GET:/api/articles/slug:foo")).toBe(false);
    expect(redisMock.__store.has("api:GET:/api/articles/6")).toBe(true);
  });

  it("GET /api/articles/:id 非法 ID → 400 参数校验失败（字段级错误）", async () => {
    const res = await request(app.getHttpServer()).get("/api/articles/abc").expect(400);

    expect(res.body).toEqual({
      code: 400,
      message: "参数校验失败",
      errors: [{ field: "id", message: "ID 必须是正整数" }],
    });
  });

  it("GET /api/articles/:id 未登录可访问（公开接口）", async () => {
    articleServiceMock.getById.mockResolvedValue({ id: 7, title: "t" });

    const res = await request(app.getHttpServer()).get("/api/articles/7").expect(200);

    expect(res.body).toMatchObject({
      code: 0,
      data: { id: 7, title: "t" },
    });
  });

  it("POST /api/articles/:id/like 点赞成功", async () => {
    articleServiceMock.like.mockResolvedValue(undefined);

    const res = await request(app.getHttpServer()).post("/api/articles/9/like").expect(200);

    expect(articleServiceMock.like).toHaveBeenCalledWith(9n);
    expect(res.body).toMatchObject({ code: 0, message: "点赞成功" });
  });
});

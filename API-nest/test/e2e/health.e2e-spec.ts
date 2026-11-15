import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { configureApp } from "../../src/app.setup.js";
import { AppModule } from "../../src/app.module.js";
import { __resetCache } from "../mocks/nestjs-cache-manager.mock.js";

// 内存 Redis + 数据库 mock：健康检查无需真实基础设施即可测
jest.mock("../../src/config/redis_config.js", () => {
  const { createRedisClientMock } = require("../mocks/redis.mock");
  const client = createRedisClientMock();
  return {
    getClient: async () => client,
    closeRedis: async () => {},
    __client: client,
  };
});

jest.mock("../../src/models/index.cjs", () => ({
  sequelize: { authenticate: jest.fn().mockResolvedValue(true) },
  Sequelize: class {},
}));

describe("Health (e2e)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => __resetCache());

  it("GET /api/health 返回统一响应包与基础设施状态", async () => {
    const res = await request(app.getHttpServer()).get("/api/health").expect(200);

    expect(res.body.code).toBe(0);
    expect(res.body.message).toBe("ok");
    expect(res.body.data).toMatchObject({
      isRedis: true,
      isMysql: true,
    });
  });

  it("健康缓存命中时直接读取 Redis 中的状态", async () => {
    const { __client } = jest.requireMock("../../src/config/redis_config.js") as { __client: { hSet: jest.Mock } };
    await __client.hSet("health", { isRedis: "1", isMysql: "0" });

    const res = await request(app.getHttpServer()).get("/api/health").expect(200);

    expect(res.body.data).toEqual({ isMysql: false, isRedis: true });
  });
});

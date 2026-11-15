import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import request from "supertest";
import { configureApp } from "../../src/app.setup.js";
import { AppModule } from "../../src/app.module.js";

// RedisModule 在模块初始化时连接 Redis；e2e 用内存客户端替代
jest.mock("../../src/config/redis_config.js", () => {
  const { createRedisClientMock } = require("../mocks/redis.mock");
  const client = createRedisClientMock();
  return {
    getClient: async () => client,
    closeRedis: async () => {},
    __client: client,
  };
});

jest.mock("../../src/dao/user.dao.js", () => ({
  userDao: {
    findById: jest.fn(),
    findByUsername: jest.fn(),
    findByEmail: jest.fn(),
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateLoginInfo: jest.fn(),
  },
}));

jest.mock("../../src/services/emailCode.service.js", () => ({
  assertCodeValid: jest.fn(),
  sendVerificationCode: jest.fn(),
}));

import { userDao } from "../../src/dao/user.dao.js";
import { __resetCache } from "../mocks/nestjs-cache-manager.mock.js";

const mockedUserDao = jest.mocked(userDao);
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
const passwordHash = bcrypt.hashSync("secret123", 4);

const makeUser = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  username: "alice",
  nickname: "Alice",
  email: "alice@example.com",
  avatar: null,
  role: 1,
  status: 1,
  password: passwordHash,
  ...overrides,
});

const userToken = (user = makeUser()) =>
  jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: "1h" });

describe("Auth (e2e)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    __resetCache();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    // 响应缓存是进程级的，用例间必须清空，否则后续请求会命中上一条用例的缓存
    __resetCache();
  });

  it("POST /api/auth/login 登录成功返回统一响应包", async () => {
    mockedUserDao.findByUsername.mockResolvedValue(makeUser() as never);

    const res = await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ username: "alice", password: "secret123" })
      .expect(200);

    expect(res.body).toMatchObject({
      code: 0,
      message: "登录成功",
      data: {
        token: expect.any(String),
        user: { id: 1, username: "alice", role: 1 },
      },
    });
    expect(res.body.data.user.password).toBeUndefined();
    expect(mockedUserDao.updateLoginInfo).toHaveBeenCalledWith(1, expect.any(String));
  });

  it("POST /api/auth/login 密码错误 → 401 AUTH_FAILED", async () => {
    mockedUserDao.findByUsername.mockResolvedValue(makeUser() as never);

    const res = await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ username: "alice", password: "wrongpass123" })
      .expect(401);

    expect(res.body).toEqual({
      code: 401,
      message: "用户名或密码错误",
      errorCode: "AUTH_FAILED",
    });
  });

  it("POST /api/auth/login 参数校验失败 → 400 且带字段级 errors", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ username: "", password: "" })
      .expect(400);

    expect(res.body.code).toBe(400);
    expect(res.body.message).toBe("参数校验失败");
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors[0]).toMatchObject({
      field: expect.any(String),
      message: expect.any(String),
    });
  });

  it("POST /api/auth/register 注册成功 → 201 注册成功", async () => {
    mockedUserDao.findByEmail.mockResolvedValue(null as never);
    mockedUserDao.findByUsername.mockResolvedValue(null as never);
    mockedUserDao.create.mockResolvedValue(makeUser({ id: 9, username: "bob" }) as never);

    const res = await request(app.getHttpServer())
      .post("/api/auth/register")
      .send({
        username: "bob",
        password: "secret123",
        email: "bob@example.com",
        code: "123456",
      })
      .expect(201);

    expect(res.body).toMatchObject({
      code: 0,
      message: "注册成功",
      data: { token: expect.any(String) },
    });
  });

  it("POST /api/auth/send-code 发送验证码", async () => {
    mockedUserDao.findByEmail.mockResolvedValue(null as never);

    const res = await request(app.getHttpServer())
      .post("/api/auth/send-code")
      .send({ email: "new@example.com" })
      .expect(200);

    expect(res.body).toEqual({
      code: 0,
      message: "验证码已发送",
      data: null,
    });
  });

  it("GET /api/auth/me 未登录 → 401 请先登录", async () => {
    const res = await request(app.getHttpServer()).get("/api/auth/me").expect(401);

    expect(res.body).toEqual({ code: 401, message: "请先登录" });
  });

  it("GET /api/auth/me 坏 token → 401 登录已过期", async () => {
    const res = await request(app.getHttpServer())
      .get("/api/auth/me")
      .set("Authorization", "Bearer bad.token")
      .expect(401);

    expect(res.body).toEqual({ code: 401, message: "登录已过期" });
  });

  it("GET /api/auth/me 携带 token → 返回当前用户", async () => {
    mockedUserDao.findById.mockResolvedValue(makeUser() as never);

    const res = await request(app.getHttpServer())
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${userToken()}`)
      .expect(200);

    expect(res.body).toMatchObject({
      code: 0,
      data: { id: 1, username: "alice" },
    });
  });

  it("PUT /api/auth/change-password 修改密码", async () => {
    mockedUserDao.findById.mockResolvedValue({
      ...makeUser(),
      getDataValue: (key: string) => (key === "password" ? passwordHash : undefined),
    } as never);

    await request(app.getHttpServer())
      .put("/api/auth/change-password")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ oldPassword: "secret123", newPassword: "newpass123" })
      .expect(200);

    expect(mockedUserDao.update).toHaveBeenCalled();
  });

  it("未匹配路由 → 404 接口不存在（对齐旧版兜底）", async () => {
    const res = await request(app.getHttpServer()).get("/api/not-exist").expect(404);

    expect(res.body).toEqual({ code: 404, message: "接口不存在" });
  });
});

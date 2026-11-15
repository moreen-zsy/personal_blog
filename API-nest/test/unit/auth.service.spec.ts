import bcrypt from "bcryptjs";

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

import { authService } from "../../src/services/auth.service.js";
import { userDao } from "../../src/dao/user.dao.js";
import {
    assertCodeValid,
    sendVerificationCode,
} from "../../src/services/emailCode.service.js";

const mockedUserDao = jest.mocked(userDao);
const mockedAssertCodeValid = jest.mocked(assertCodeValid);
const mockedSendCode = jest.mocked(sendVerificationCode);

const passwordHash = () => bcrypt.hashSync("secret123", 4);

const makeUser = (overrides: Record<string, unknown> = {}) => ({
    id: 1,
    username: "alice",
    nickname: "Alice",
    email: "alice@example.com",
    avatar: null,
    role: 1,
    status: 1,
    password: passwordHash(),
    ...overrides,
});

beforeEach(() => jest.clearAllMocks());

describe("authService.login", () => {
    it("登录成功返回 token 与用户信息，并更新登录信息", async () => {
        mockedUserDao.findByUsername.mockResolvedValue(makeUser() as never);

        const result = await authService.login(
            { username: "alice", password: "secret123" },
            "1.2.3.4"
        );

        expect(typeof result.token).toBe("string");
        expect(result.user).toMatchObject({
            id: 1,
            username: "alice",
            role: 1,
        });
        expect(result.user).not.toHaveProperty("password");
        expect(mockedUserDao.updateLoginInfo).toHaveBeenCalledWith(1, "1.2.3.4");
    });

    it("用户不存在 → 401 AUTH_FAILED", async () => {
        mockedUserDao.findByUsername.mockResolvedValue(null as never);
        await expect(
            authService.login({ username: "nobody", password: "x" }, "ip")
        ).rejects.toMatchObject({
            status: 401,
            code: "AUTH_FAILED",
            message: "用户名或密码错误",
        });
    });

    it("密码错误 → 401 AUTH_FAILED", async () => {
        mockedUserDao.findByUsername.mockResolvedValue(makeUser() as never);
        await expect(
            authService.login({ username: "alice", password: "wrong" }, "ip")
        ).rejects.toMatchObject({ status: 401, code: "AUTH_FAILED" });
    });

    it("账号被禁用 → 403 USER_DISABLED", async () => {
        mockedUserDao.findByUsername.mockResolvedValue(
            makeUser({ status: 0 }) as never
        );
        await expect(
            authService.login({ username: "alice", password: "secret123" }, "ip")
        ).rejects.toMatchObject({
            status: 403,
            code: "USER_DISABLED",
        });
    });
});

describe("authService.register", () => {
    const dto = {
        username: "bob",
        password: "secret123",
        nickname: "Bob",
        email: "bob@example.com",
        code: "123456",
    };

    it("注册成功创建用户并返回 token", async () => {
        mockedUserDao.findByEmail.mockResolvedValue(null as never);
        mockedUserDao.findByUsername.mockResolvedValue(null as never);
        mockedUserDao.create.mockResolvedValue(
            makeUser({ id: 9, username: "bob" }) as never
        );

        const result = await authService.register(dto);

        expect(mockedAssertCodeValid).toHaveBeenCalledWith(
            "bob@example.com",
            "register",
            "123456"
        );
        expect(mockedUserDao.create).toHaveBeenCalled();
        const created = mockedUserDao.create.mock.calls[0][0] as {
            password: string;
            role: number;
        };
        expect(created.password).not.toBe("secret123"); // 已加密
        expect(created.role).toBe(1);
        expect(typeof result.token).toBe("string");
    });

    it("邮箱已存在 → 409 EMAIL_EXISTS", async () => {
        mockedUserDao.findByEmail.mockResolvedValue(makeUser() as never);
        await expect(authService.register(dto)).rejects.toMatchObject({
            status: 409,
            code: "EMAIL_EXISTS",
        });
    });

    it("缺少验证码 → 400 CODE_REQUIRED", async () => {
        mockedUserDao.findByEmail.mockResolvedValue(null as never);
        await expect(
            authService.register({ ...dto, code: "" })
        ).rejects.toMatchObject({ status: 400, code: "CODE_REQUIRED" });
    });

    it("用户名已存在 → 409 USERNAME_EXISTS", async () => {
        mockedUserDao.findByEmail.mockResolvedValue(null as never);
        mockedUserDao.findByUsername.mockResolvedValue(makeUser() as never);
        await expect(authService.register(dto)).rejects.toMatchObject({
            status: 409,
            code: "USERNAME_EXISTS",
        });
    });
});

describe("authService.sendCode", () => {
    it("注册场景邮箱已被使用 → 409 EMAIL_EXISTS", async () => {
        mockedUserDao.findByEmail.mockResolvedValue(makeUser() as never);
        await expect(
            authService.sendCode({ email: "alice@example.com", type: "register" })
        ).rejects.toMatchObject({ status: 409, code: "EMAIL_EXISTS" });
    });

    it("正常发送验证码", async () => {
        mockedUserDao.findByEmail.mockResolvedValue(null as never);
        await authService.sendCode({ email: "new@example.com" });
        expect(mockedSendCode).toHaveBeenCalledWith("new@example.com", "register");
    });

    it("邮箱为空 → 400 EMAIL_REQUIRED", async () => {
        await expect(
            authService.sendCode({ email: "" })
        ).rejects.toMatchObject({ status: 400, code: "EMAIL_REQUIRED" });
    });
});

describe("authService.changePassword", () => {
    const sequelizeLikeUser = (hash: string) =>
        makeUser({
            password: undefined,
            getDataValue: (key: string) => (key === "password" ? hash : undefined),
        });

    it("修改成功后调用 dao.update 更新加密密码", async () => {
        mockedUserDao.findById.mockResolvedValue(
            sequelizeLikeUser(passwordHash()) as never
        );
        await authService.changePassword(1, {
            oldPassword: "secret123",
            newPassword: "newpass123",
        });
        expect(mockedUserDao.update).toHaveBeenCalled();
        const patch = mockedUserDao.update.mock.calls[0][1] as {
            password: string;
        };
        expect(patch.password).not.toBe("newpass123"); // 已加密
    });

    it("原密码错误 → 400 OLD_PASSWORD_ERROR", async () => {
        mockedUserDao.findById.mockResolvedValue(
            sequelizeLikeUser(passwordHash()) as never
        );
        await expect(
            authService.changePassword(1, {
                oldPassword: "bad",
                newPassword: "newpass123",
            })
        ).rejects.toMatchObject({ status: 400, code: "OLD_PASSWORD_ERROR" });
    });

    it("用户不存在 → 404 USER_NOT_FOUND", async () => {
        mockedUserDao.findById.mockResolvedValue(null as never);
        await expect(
            authService.changePassword(999, {
                oldPassword: "x",
                newPassword: "y",
            })
        ).rejects.toMatchObject({ status: 404, code: "USER_NOT_FOUND" });
    });
});

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { userDao } from "../dao/user.dao.js";
import createHttpError from "http-errors";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

export interface LoginDto {
  username: string;
  password: string;
}

export interface RegisterDto {
  username: string;
  password: string;
  nickname?: string;
  email?: string;
}

export interface ChangePasswordDto {
  oldPassword: string;
  newPassword: string;
}

export const authService = {
  login: async (dto: LoginDto, ip: string) => {
    const user = await userDao.findByUsername(dto.username);
    if (!user) {
      throw createHttpError(401, "用户名或密码错误", { code: "AUTH_FAILED" });
    }

    if (user.status === 0) {
      throw createHttpError(403, "账号已被禁用", { code: "USER_DISABLED" });
    }

    const isValid = await bcrypt.compare(dto.password, user.password);
    if (!isValid) {
      throw createHttpError(401, "用户名或密码错误", { code: "AUTH_FAILED" });
    }

    // 更新登录信息
    await userDao.updateLoginInfo(user.id, ip);

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"] }
    );

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
      },
    };
  },

  register: async (dto: RegisterDto) => {
    const existUser = await userDao.findByUsername(dto.username);
    if (existUser) {
      throw createHttpError(409, "用户名已存在", { code: "USERNAME_EXISTS" });
    }

    if (dto.email) {
      const existEmail = await userDao.findByEmail(dto.email);
      if (existEmail) {
        throw createHttpError(409, "邮箱已被使用", { code: "EMAIL_EXISTS" });
      }
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const user = await userDao.create({
      ...dto,
      password: hashedPassword,
      role: 1,
      status: 1,
    });

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"] }
    );

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
      },
    };
  },

  getCurrentUser: async (userId: number | bigint) => {
    const user = await userDao.findById(userId);
    if (!user) {
      throw createHttpError(404, "用户不存在", { code: "USER_NOT_FOUND" });
    }
    return user;
  },

  changePassword: async (userId: number | bigint, dto: ChangePasswordDto) => {
    const user = await userDao.findById(userId);
    if (!user) {
      throw createHttpError(404, "用户不存在", { code: "USER_NOT_FOUND" });
    }

    const isValid = await bcrypt.compare(
      dto.oldPassword,
      user.getDataValue("password")
    );
    if (!isValid) {
      throw createHttpError(400, "原密码错误", { code: "OLD_PASSWORD_ERROR" });
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    await userDao.update(userId, { password: hashedPassword });
  },
};

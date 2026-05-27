import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { userDao } from "../dao/user.dao.js";
import { AppError } from "../middlewares/error.js";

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
      throw new AppError(401, "AUTH_FAILED", "用户名或密码错误");
    }

    if (user.status === 0) {
      throw new AppError(403, "USER_DISABLED", "账号已被禁用");
    }

    const isValid = await bcrypt.compare(dto.password, user.password);
    if (!isValid) {
      throw new AppError(401, "AUTH_FAILED", "用户名或密码错误");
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
      throw new AppError(409, "USERNAME_EXISTS", "用户名已存在");
    }

    if (dto.email) {
      const existEmail = await userDao.findByEmail(dto.email);
      if (existEmail) {
        throw new AppError(409, "EMAIL_EXISTS", "邮箱已被使用");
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
      throw new AppError(404, "USER_NOT_FOUND", "用户不存在");
    }
    return user;
  },

  changePassword: async (userId: number | bigint, dto: ChangePasswordDto) => {
    const user = await userDao.findById(userId);
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "用户不存在");
    }

    const isValid = await bcrypt.compare(dto.oldPassword, user.getDataValue("password"));
    if (!isValid) {
      throw new AppError(400, "OLD_PASSWORD_ERROR", "原密码错误");
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    await userDao.update(userId, { password: hashedPassword });
  },
};

import bcrypt from "bcryptjs";
import createHttpError from "http-errors";
import { userDao } from "../dao/user.dao.js";

export interface UpdateUserDto {
  nickname?: string;
  email?: string;
  avatar?: string;
  bio?: string;
}

export interface CreateUserDto {
  username: string;
  password: string;
  nickname?: string;
  email?: string;
  role?: number;
}

export const userService = {
  getList: async (query: any = {}, page = 1, pageSize = 10) => {
    return userDao.findAll(query, page, pageSize);
  },

  getById: async (id: number | bigint) => {
    const user = await userDao.findById(id);
    if (!user) {
      throw createHttpError(404, "用户不存在", { code: "USER_NOT_FOUND" });
    }
    return user;
  },

  create: async (dto: CreateUserDto) => {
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
    return userDao.create({
      ...dto,
      password: hashedPassword,
      status: 1,
    });
  },

  update: async (id: number | bigint, dto: UpdateUserDto) => {
    const user = await userDao.findById(id);
    if (!user) {
      throw createHttpError(404, "用户不存在", { code: "USER_NOT_FOUND" });
    }

    if (dto.email && dto.email !== user.email) {
      const existEmail = await userDao.findByEmail(dto.email);
      if (existEmail) {
        throw createHttpError(409, "邮箱已被使用", { code: "EMAIL_EXISTS" });
      }
    }

    await userDao.update(id, dto);
    return userDao.findById(id);
  },

  updateStatus: async (id: number | bigint, status: number) => {
    const user = await userDao.findById(id);
    if (!user) {
      throw createHttpError(404, "用户不存在", { code: "USER_NOT_FOUND" });
    }
    await userDao.update(id, { status });
  },

  updateRole: async (id: number | bigint, role: number) => {
    const user = await userDao.findById(id);
    if (!user) {
      throw createHttpError(404, "用户不存在", { code: "USER_NOT_FOUND" });
    }
    await userDao.update(id, { role });
  },

  delete: async (id: number | bigint) => {
    const user = await userDao.findById(id);
    if (!user) {
      throw createHttpError(404, "用户不存在", { code: "USER_NOT_FOUND" });
    }
    await userDao.deleteById(id);
  },
};

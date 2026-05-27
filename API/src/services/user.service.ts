import bcrypt from "bcryptjs";
import { userDao } from "../dao/user.dao.js";
import { AppError } from "../middlewares/error.js";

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
      throw new AppError(404, "USER_NOT_FOUND", "用户不存在");
    }
    return user;
  },

  create: async (dto: CreateUserDto) => {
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
    return userDao.create({
      ...dto,
      password: hashedPassword,
      status: 1,
    });
  },

  update: async (id: number | bigint, dto: UpdateUserDto) => {
    const user = await userDao.findById(id);
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "用户不存在");
    }

    if (dto.email && dto.email !== user.email) {
      const existEmail = await userDao.findByEmail(dto.email);
      if (existEmail) {
        throw new AppError(409, "EMAIL_EXISTS", "邮箱已被使用");
      }
    }

    await userDao.update(id, dto);
    return userDao.findById(id);
  },

  updateStatus: async (id: number | bigint, status: number) => {
    const user = await userDao.findById(id);
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "用户不存在");
    }
    await userDao.update(id, { status });
  },

  updateRole: async (id: number | bigint, role: number) => {
    const user = await userDao.findById(id);
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "用户不存在");
    }
    await userDao.update(id, { role });
  },

  delete: async (id: number | bigint) => {
    const user = await userDao.findById(id);
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "用户不存在");
    }
    await userDao.deleteById(id);
  },
};

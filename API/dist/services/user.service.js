import bcrypt from "bcryptjs";
import { userDao } from "../dao/user.dao.js";
import { AppError } from "../middlewares/error.js";
export const userService = {
    getList: async (query = {}, page = 1, pageSize = 10) => {
        return userDao.findAll(query, page, pageSize);
    },
    getById: async (id) => {
        const user = await userDao.findById(id);
        if (!user) {
            throw new AppError(404, "USER_NOT_FOUND", "用户不存在");
        }
        return user;
    },
    create: async (dto) => {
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
    update: async (id, dto) => {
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
    updateStatus: async (id, status) => {
        const user = await userDao.findById(id);
        if (!user) {
            throw new AppError(404, "USER_NOT_FOUND", "用户不存在");
        }
        await userDao.update(id, { status });
    },
    updateRole: async (id, role) => {
        const user = await userDao.findById(id);
        if (!user) {
            throw new AppError(404, "USER_NOT_FOUND", "用户不存在");
        }
        await userDao.update(id, { role });
    },
    delete: async (id) => {
        const user = await userDao.findById(id);
        if (!user) {
            throw new AppError(404, "USER_NOT_FOUND", "用户不存在");
        }
        await userDao.deleteById(id);
    },
};

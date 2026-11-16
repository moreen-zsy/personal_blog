import { linkDao } from "../dao/link.dao.js";
import { AppError } from "../middlewares/error.js";
export const linkService = {
    getList: async (query = {}) => {
        return linkDao.findAll(query);
    },
    getEnabled: async () => {
        return linkDao.findEnabled();
    },
    getById: async (id) => {
        const link = await linkDao.findById(id);
        if (!link) {
            throw new AppError(404, "LINK_NOT_FOUND", "友链不存在");
        }
        return link;
    },
    create: async (dto) => {
        return linkDao.create({
            ...dto,
            status: 1,
        });
    },
    update: async (id, dto) => {
        const link = await linkDao.findById(id);
        if (!link) {
            throw new AppError(404, "LINK_NOT_FOUND", "友链不存在");
        }
        await linkDao.update(id, dto);
        return linkDao.findById(id);
    },
    updateStatus: async (id, status) => {
        const link = await linkDao.findById(id);
        if (!link) {
            throw new AppError(404, "LINK_NOT_FOUND", "友链不存在");
        }
        await linkDao.updateStatus(id, status);
    },
    delete: async (id) => {
        const link = await linkDao.findById(id);
        if (!link) {
            throw new AppError(404, "LINK_NOT_FOUND", "友链不存在");
        }
        await linkDao.deleteById(id);
    },
};

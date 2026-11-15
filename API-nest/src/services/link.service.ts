import { linkDao } from "../dao/link.dao.js";
import createHttpError from "http-errors";
import { getOrSet, delCache } from "../utils/cache.js";

export interface CreateLinkDto {
    name: string;
    url: string;
    logo?: string;
    description?: string;
    sortOrder?: number;
}

export interface UpdateLinkDto {
    name?: string;
    url?: string;
    logo?: string;
    description?: string;
    sortOrder?: number;
    status?: number;
}

export const linkService = {
    getList: async (query: any = {}) => {
        return linkDao.findAll(query);
    },

    getEnabled: async () => {
        return getOrSet("link:enabled", async () => {
            return linkDao.findEnabled();
        });
    },

    getById: async (id: number | bigint) => {
        const link = await linkDao.findById(id);
        if (!link) {
            throw createHttpError(404, "友链不存在", {
                code: "LINK_NOT_FOUND",
            });
        }
        return link;
    },

    create: async (dto: CreateLinkDto) => {
        const link = await linkDao.create({
            ...dto,
            status: 1,
        });
        await delCache("link:enabled");
        return link;
    },

    update: async (id: number | bigint, dto: UpdateLinkDto) => {
        const link = await linkDao.findById(id);
        if (!link) {
            throw createHttpError(404, "友链不存在", {
                code: "LINK_NOT_FOUND",
            });
        }
        await linkDao.update(id, dto);
        await delCache("link:enabled");
        return linkDao.findById(id);
    },

    updateStatus: async (id: number | bigint, status: number) => {
        const link = await linkDao.findById(id);
        if (!link) {
            throw createHttpError(404, "友链不存在", {
                code: "LINK_NOT_FOUND",
            });
        }
        await linkDao.updateStatus(id, status);
        await delCache("link:enabled");
    },

    delete: async (id: number | bigint) => {
        const link = await linkDao.findById(id);
        if (!link) {
            throw createHttpError(404, "友链不存在", {
                code: "LINK_NOT_FOUND",
            });
        }
        await linkDao.deleteById(id);
        await delCache("link:enabled");
    },
};

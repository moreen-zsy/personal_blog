import { linkDao } from "../dao/link.dao.js";
import { AppError } from "../middlewares/error.js";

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
    return linkDao.findEnabled();
  },

  getById: async (id: number | bigint) => {
    const link = await linkDao.findById(id);
    if (!link) {
      throw new AppError(404, "LINK_NOT_FOUND", "友链不存在");
    }
    return link;
  },

  create: async (dto: CreateLinkDto) => {
    return linkDao.create({
      ...dto,
      status: 1,
    });
  },

  update: async (id: number | bigint, dto: UpdateLinkDto) => {
    const link = await linkDao.findById(id);
    if (!link) {
      throw new AppError(404, "LINK_NOT_FOUND", "友链不存在");
    }
    await linkDao.update(id, dto);
    return linkDao.findById(id);
  },

  updateStatus: async (id: number | bigint, status: number) => {
    const link = await linkDao.findById(id);
    if (!link) {
      throw new AppError(404, "LINK_NOT_FOUND", "友链不存在");
    }
    await linkDao.updateStatus(id, status);
  },

  delete: async (id: number | bigint) => {
    const link = await linkDao.findById(id);
    if (!link) {
      throw new AppError(404, "LINK_NOT_FOUND", "友链不存在");
    }
    await linkDao.deleteById(id);
  },
};

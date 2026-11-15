import slugify from "slugify";
import createHttpError from "http-errors";
import { tagDao } from "../dao/tag.dao.js";
import { getOrSet, delCache } from "../utils/cache.js";

export interface CreateTagDto {
    name: string;
    color?: string;
}

export interface UpdateTagDto {
    name?: string;
    color?: string;
}

export const tagService = {
    getList: async (query: any = {}, page = 1, pageSize = 50) => {
        return tagDao.findAll(query, page, pageSize);
    },

    getCloud: async () => {
        return getOrSet("tag:cloud", async () => {
            return tagDao.findAllForCloud();
        });
    },

    getById: async (id: number | bigint) => {
        const tag = await tagDao.findById(id);
        if (!tag) {
            throw createHttpError(404, "标签不存在", { code: "TAG_NOT_FOUND" });
        }
        return tag;
    },

    getBySlug: async (slug: string) => {
        const tag = await tagDao.findBySlug(slug);
        if (!tag) {
            throw createHttpError(404, "标签不存在", { code: "TAG_NOT_FOUND" });
        }
        return tag;
    },

    create: async (dto: CreateTagDto) => {
        const existTag = await tagDao.findByName(dto.name);
        if (existTag) {
            throw createHttpError(409, "标签已存在", { code: "TAG_EXISTS" });
        }

        const slug = slugify(dto.name, {
            lower: true,
            strict: true,
            locale: "zh",
        });
        const tag = await tagDao.create({
            ...dto,
            slug,
            articleCount: 0,
        });
        await delCache("tag:cloud");
        return tag;
    },

    update: async (id: number | bigint, dto: UpdateTagDto) => {
        const tag = await tagDao.findById(id);
        if (!tag) {
            throw createHttpError(404, "标签不存在", { code: "TAG_NOT_FOUND" });
        }

        const updateData: any = { ...dto };

        // 如果名称变了，更新 slug
        if (dto.name && dto.name !== tag.name) {
            const existTag = await tagDao.findByName(dto.name);
            if (existTag && existTag.id !== id) {
                throw createHttpError(409, "标签名称已存在", {
                    code: "TAG_EXISTS",
                });
            }
            updateData.slug = slugify(dto.name, {
                lower: true,
                strict: true,
                locale: "zh",
            });
        }

        await tagDao.update(id, updateData);
        await delCache("tag:cloud");
        return tagDao.findById(id);
    },

    delete: async (id: number | bigint) => {
        const tag = await tagDao.findById(id);
        if (!tag) {
            throw createHttpError(404, "标签不存在", { code: "TAG_NOT_FOUND" });
        }
        await tagDao.deleteById(id);
        await delCache("tag:cloud");
    },

    // 批量创建或获取标签
    getOrCreateTags: async (names: string[]) => {
        const tags = [];
        let changed = false;
        for (const name of names) {
            const trimmedName = name.trim();
            if (!trimmedName) continue;

            let tag = await tagDao.findByName(trimmedName);
            if (!tag) {
                const slug = slugify(trimmedName, {
                    lower: true,
                    strict: true,
                    locale: "zh",
                });
                tag = await tagDao.create({
                    name: trimmedName,
                    slug,
                    articleCount: 0,
                });
                changed = true;
            }
            tags.push(tag);
        }
        if (changed) {
            await delCache("tag:cloud");
        }
        return tags;
    },
};

import slugify from "slugify";
import { tagDao } from "../dao/tag.dao.js";
import { AppError } from "../middlewares/error.js";
export const tagService = {
    getList: async (query = {}, page = 1, pageSize = 50) => {
        return tagDao.findAll(query, page, pageSize);
    },
    getCloud: async () => {
        return tagDao.findAllForCloud();
    },
    getById: async (id) => {
        const tag = await tagDao.findById(id);
        if (!tag) {
            throw new AppError(404, "TAG_NOT_FOUND", "标签不存在");
        }
        return tag;
    },
    getBySlug: async (slug) => {
        const tag = await tagDao.findBySlug(slug);
        if (!tag) {
            throw new AppError(404, "TAG_NOT_FOUND", "标签不存在");
        }
        return tag;
    },
    create: async (dto) => {
        const existTag = await tagDao.findByName(dto.name);
        if (existTag) {
            throw new AppError(409, "TAG_EXISTS", "标签已存在");
        }
        const slug = slugify(dto.name, { lower: true, strict: true, locale: "zh" });
        return tagDao.create({
            ...dto,
            slug,
            articleCount: 0,
        });
    },
    update: async (id, dto) => {
        const tag = await tagDao.findById(id);
        if (!tag) {
            throw new AppError(404, "TAG_NOT_FOUND", "标签不存在");
        }
        const updateData = { ...dto };
        // 如果名称变了，更新 slug
        if (dto.name && dto.name !== tag.name) {
            const existTag = await tagDao.findByName(dto.name);
            if (existTag && existTag.id !== id) {
                throw new AppError(409, "TAG_EXISTS", "标签名称已存在");
            }
            updateData.slug = slugify(dto.name, { lower: true, strict: true, locale: "zh" });
        }
        await tagDao.update(id, updateData);
        return tagDao.findById(id);
    },
    delete: async (id) => {
        const tag = await tagDao.findById(id);
        if (!tag) {
            throw new AppError(404, "TAG_NOT_FOUND", "标签不存在");
        }
        await tagDao.deleteById(id);
    },
    // 批量创建或获取标签
    getOrCreateTags: async (names) => {
        const tags = [];
        for (const name of names) {
            const trimmedName = name.trim();
            if (!trimmedName)
                continue;
            let tag = await tagDao.findByName(trimmedName);
            if (!tag) {
                const slug = slugify(trimmedName, { lower: true, strict: true, locale: "zh" });
                tag = await tagDao.create({ name: trimmedName, slug, articleCount: 0 });
            }
            tags.push(tag);
        }
        return tags;
    },
};

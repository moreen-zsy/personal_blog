import createHttpError from "http-errors";
import db from "../models/index.cjs";
import { tagDao } from "../dao/tag.dao.js";
import { getOrSet, delCache, delCachePattern } from "../utils/cache.js";
import { makeSlug } from "../utils/slug.js";

const { ArticleTag, Category } = db;

export interface CreateTagDto {
    name: string;
    color?: string;
    categoryId: number | bigint;
}

export interface UpdateTagDto {
    name?: string;
    color?: string;
    categoryId?: number | bigint | null;
}

async function assertCategory(categoryId: number | bigint | null | undefined) {
    if (categoryId === null || categoryId === undefined) return;
    const category = await Category.findByPk(categoryId);
    if (!category) {
        throw createHttpError(400, "所属分类不存在", {
            code: "CATEGORY_NOT_FOUND",
        });
    }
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
        await assertCategory(dto.categoryId);

        const slug = makeSlug(dto.name, "tag", 50);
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
        await assertCategory(dto.categoryId);

        // 如果名称变了，更新 slug
        if (dto.name && dto.name !== tag.name) {
            const existTag = await tagDao.findByName(dto.name);
            if (existTag && existTag.id !== id) {
                throw createHttpError(409, "标签名称已存在", {
                    code: "TAG_EXISTS",
                });
            }
            updateData.slug = makeSlug(dto.name, "tag", 50);
        }

        await tagDao.update(id, updateData);
        await delCache("tag:cloud");
        // 标签名会出现在文章响应里，改名后清掉文章缓存
        await delCachePattern("api:GET:/api/articles*");
        return tagDao.findById(id);
    },

    delete: async (id: number | bigint) => {
        const tag = await tagDao.findById(id);
        if (!tag) {
            throw createHttpError(404, "标签不存在", { code: "TAG_NOT_FOUND" });
        }
        // 先清掉文章-标签关联，避免留下悬空 tag_id
        await ArticleTag.destroy({ where: { tagId: id } });
        await tagDao.deleteById(id);
        await delCache("tag:cloud");
        await delCachePattern("api:GET:/api/articles*");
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
                const slug = makeSlug(trimmedName, "tag", 50);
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

import slugify from "slugify";
import createHttpError from "http-errors";
import { categoryDao } from "../dao/category.dao.js";
import { getOrSet, delCache } from "../utils/cache.js";

export interface CreateCategoryDto {
    name: string;
    description?: string;
    icon?: string;
    parentId?: number | bigint | null;
    sortOrder?: number;
}

export interface UpdateCategoryDto {
    name?: string;
    description?: string;
    icon?: string;
    parentId?: number | bigint | null;
    sortOrder?: number;
}

export const categoryService = {
    getList: async (query: any = {}) => {
        return categoryDao.findAll(query);
    },

    getTree: async () => {
        return getOrSet("category:tree", async () => {
            const categories = await categoryDao.findAll();
            // 构建树形结构
            const buildTree = (
                items: any[],
                parentId: number | bigint | null = null
            ): any[] => {
                return items
                    .filter((item) => {
                        const itemParentId = item.parentId;
                        return parentId === null
                            ? itemParentId === null ||
                                  itemParentId === undefined
                            : itemParentId === parentId;
                    })
                    .map((item) => ({
                        ...item.toJSON(),
                        children: buildTree(items, item.id),
                    }));
            };
            return buildTree(categories);
        });
    },

    getWithArticleCount: async () => {
        return getOrSet("category:withCount", async () => {
            return categoryDao.findWithArticleCount();
        });
    },

    getById: async (id: number | bigint) => {
        const category = await categoryDao.findById(id);
        if (!category) {
            throw createHttpError(404, "分类不存在", {
                code: "CATEGORY_NOT_FOUND",
            });
        }
        return category;
    },
    /** slug短链接， */
    getBySlug: async (slug: string) => {
        const category = await categoryDao.findBySlug(slug);
        if (!category) {
            throw createHttpError(404, "分类不存在", {
                code: "CATEGORY_NOT_FOUND",
            });
        }
        return category;
    },

    create: async (dto: CreateCategoryDto) => {
        const slug = slugify(dto.name, {
            lower: true,
            strict: true,
            locale: "zh",
        });
        const existCategory = await categoryDao.findBySlug(slug);
        if (existCategory) {
            throw createHttpError(409, "分类已存在", {
                code: "CATEGORY_EXISTS",
            });
        }

        const category = await categoryDao.create({
            ...dto,
            slug,
            articleCount: 0,
        });

        await delCache("category:tree", "category:withCount");
        return category;
    },

    update: async (id: number | bigint, dto: UpdateCategoryDto) => {
        const category = await categoryDao.findById(id);
        if (!category) {
            throw createHttpError(404, "分类不存在", {
                code: "CATEGORY_NOT_FOUND",
            });
        }

        const updateData: any = { ...dto };

        // 如果名称变了，更新 slug
        if (dto.name && dto.name !== category.name) {
            const slug = slugify(dto.name, {
                lower: true,
                strict: true,
                locale: "zh",
            });
            const existCategory = await categoryDao.findBySlug(slug);
            if (existCategory && existCategory.id !== id) {
                throw createHttpError(409, "分类名称已存在", {
                    code: "CATEGORY_EXISTS",
                });
            }
            updateData.slug = slug;
        }

        await categoryDao.update(id, updateData);
        await delCache("category:tree", "category:withCount");
        return categoryDao.findById(id);
    },

    delete: async (id: number | bigint) => {
        const category = await categoryDao.findById(id);
        if (!category) {
            throw createHttpError(404, "分类不存在", {
                code: "CATEGORY_NOT_FOUND",
            });
        }
        await categoryDao.deleteById(id);
        await delCache("category:tree", "category:withCount");
    },
};

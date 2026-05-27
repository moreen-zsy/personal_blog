import slugify from "slugify";
import { categoryDao } from "../dao/category.dao.js";
import { AppError } from "../middlewares/error.js";

export interface CreateCategoryDto {
  name: string;
  description?: string;
  icon?: string;
  parentId?: number | bigint;
  sortOrder?: number;
}

export interface UpdateCategoryDto {
  name?: string;
  description?: string;
  icon?: string;
  parentId?: number | bigint;
  sortOrder?: number;
}

export const categoryService = {
  getList: async (query: any = {}) => {
    return categoryDao.findAll(query);
  },

  getTree: async () => {
    const categories = await categoryDao.findAll();
    // 构建树形结构
    const buildTree = (items: any[], parentId: number | bigint | null = null): any[] => {
      return items
        .filter((item) => {
          const itemParentId = item.parentId;
          return parentId === null
            ? itemParentId === null || itemParentId === undefined
            : itemParentId === parentId;
        })
        .map((item) => ({
          ...item.toJSON(),
          children: buildTree(items, item.id),
        }));
    };
    return buildTree(categories);
  },

  getWithArticleCount: async () => {
    return categoryDao.findWithArticleCount();
  },

  getById: async (id: number | bigint) => {
    const category = await categoryDao.findById(id);
    if (!category) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "分类不存在");
    }
    return category;
  },

  getBySlug: async (slug: string) => {
    const category = await categoryDao.findBySlug(slug);
    if (!category) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "分类不存在");
    }
    return category;
  },

  create: async (dto: CreateCategoryDto) => {
    const slug = slugify(dto.name, { lower: true, strict: true, locale: "zh" });
    const existCategory = await categoryDao.findBySlug(slug);
    if (existCategory) {
      throw new AppError(409, "CATEGORY_EXISTS", "分类已存在");
    }

    return categoryDao.create({
      ...dto,
      slug,
      articleCount: 0,
    });
  },

  update: async (id: number | bigint, dto: UpdateCategoryDto) => {
    const category = await categoryDao.findById(id);
    if (!category) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "分类不存在");
    }

    const updateData: any = { ...dto };

    // 如果名称变了，更新 slug
    if (dto.name && dto.name !== category.name) {
      const slug = slugify(dto.name, { lower: true, strict: true, locale: "zh" });
      const existCategory = await categoryDao.findBySlug(slug);
      if (existCategory && existCategory.id !== id) {
        throw new AppError(409, "CATEGORY_EXISTS", "分类名称已存在");
      }
      updateData.slug = slug;
    }

    await categoryDao.update(id, updateData);
    return categoryDao.findById(id);
  },

  delete: async (id: number | bigint) => {
    const category = await categoryDao.findById(id);
    if (!category) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "分类不存在");
    }
    await categoryDao.deleteById(id);
  },
};

/**
 * ### 分类接口 (Category API)
 *
 * 对应后端路由: `/api/categories`
 *
 * | #  | 方法   | 路径                      | 认证 | 描述             |
 * |----|--------|---------------------------|------|------------------|
 * | 1  | GET    | `/categories/tree`        | ❌   | 树形分类结构     |
 * | 2  | GET    | `/categories/with-count`  | ❌   | 带文章数量的列表 |
 * | 3  | GET    | `/categories/slug/:slug`  | ❌   | 通过 slug 获取   |
 * | 4  | GET    | `/categories/:id`         | ❌   | 通过 ID 获取     |
 * | 5  | GET    | `/categories/`            | ✅   | 分类列表(后台)   |
 * | 6  | POST   | `/categories/`            | ✅   | 创建分类         |
 * | 7  | PUT    | `/categories/:id`         | ✅   | 更新分类         |
 * | 8  | DELETE | `/categories/:id`         | ✅   | 删除分类         |
 */
import { axiosInstance } from "../axios_instance";

// ======================== 类型定义 ========================

/** 分类信息 */
export interface Category {
    id: number;
    name: string;
    slug: string;
    description?: string;
    icon?: string;
    parentId?: number | null;
    sortOrder: number;
    createdAt: string;
    updatedAt: string;
}

/** 树形分类（含 children） */
export interface CategoryTree extends Category {
    children: CategoryTree[];
}

/** 带文章数量的分类 */
export interface CategoryWithCount extends Category {
    articleCount: number;
}

/** 创建分类请求体 */
export interface CreateCategoryPayload {
    name: string;
    description?: string;
    icon?: string;
    parentId?: number | null;
    sortOrder?: number;
}

/** 更新分类请求体 */
export type UpdateCategoryPayload = Partial<CreateCategoryPayload>;

/** 更新分类的 mutation 变量（id + data 组合） */
export interface UpdateCategoryVariables {
    id: number;
    data: UpdateCategoryPayload;
}

// ======================== 查询接口 ========================

/**
 * 获取树形分类结构
 *
 * - 路径: `GET /api/categories/tree`
 * - 认证: 无需认证
 *
 * @returns 嵌套的树形分类数组，父分类包含 `children` 字段
 */
export async function fetchCategoryTree(): Promise<CategoryTree[]> {
    const res = await axiosInstance.get("/api/categories/tree");
    return res.data;
}

/**
 * 获取带文章数量的分类列表
 *
 * - 路径: `GET /api/categories/with-count`
 * - 认证: 无需认证
 *
 * @returns 每个分类附带 `articleCount` 字段的列表
 */
export async function fetchCategoriesWithCount(): Promise<CategoryWithCount[]> {
    const res = await axiosInstance.get("/api/categories/with-count");
    return res.data;
}

/**
 * 通过 slug 获取分类详情
 *
 * - 路径: `GET /api/categories/slug/:slug`
 * - 认证: 无需认证
 *
 * @param slug - 分类的 URL slug
 * @returns 分类详情
 */
export async function fetchCategoryBySlug(slug: string): Promise<Category> {
    const res = await axiosInstance.get(`/api/categories/slug/${slug}`);
    return res.data;
}

/**
 * 通过 ID 获取分类详情
 *
 * - 路径: `GET /api/categories/:id`
 * - 认证: 无需认证
 *
 * @param id - 分类 ID
 * @returns 分类详情
 */
export async function fetchCategoryById(id: number): Promise<Category> {
    const res = await axiosInstance.get(`/api/categories/${id}`);
    return res.data;
}

/**
 * 获取分类列表（后台管理）
 *
 * - 路径: `GET /api/categories/`
 * - 认证: 需要认证
 *
 * @returns 所有分类的平铺列表
 */
export async function fetchCategories(): Promise<Category[]> {
    const res = await axiosInstance.get("/api/categories/");
    return res.data;
}

// ======================== 写入接口 ========================

/**
 * 创建分类
 *
 * - 路径: `POST /api/categories/`
 * - 认证: 需要认证
 *
 * @param data - 分类创建数据（`name` 必填）
 * @returns 新创建的分类
 */
export async function createCategory(
    data: CreateCategoryPayload
): Promise<Category> {
    const res = await axiosInstance.post("/api/categories/", data);
    return res.data;
}

/**
 * 更新分类
 *
 * - 路径: `PUT /api/categories/:id`
 * - 认证: 需要认证
 *
 * @param id - 分类 ID
 * @param data - 要更新的字段（至少一个）
 * @returns 更新后的分类
 */
export async function updateCategory(
    id: number,
    data: UpdateCategoryPayload
): Promise<Category> {
    const res = await axiosInstance.put(`/api/categories/${id}`, data);
    return res.data;
}

/**
 * 删除分类
 *
 * - 路径: `DELETE /api/categories/:id`
 * - 认证: 需要认证
 *
 * @param id - 分类 ID
 * @returns 操作结果
 */
export async function deleteCategory(id: number): Promise<any> {
    return axiosInstance.delete(`/api/categories/${id}`);
}

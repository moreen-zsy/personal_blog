import { categoryService } from "../../services/category.service.js";
import {
    createCategorySchema,
} from "@blog/shared/schema/category";
import { protectedProcedure, publicProcedure, router } from "../trpc.js";
import { categoryListInput, categoryUpdateInput, idInput, slugInput } from "../schemas.js";

export const categoryRouter = router({
    /** 分类列表（需登录，可按 parentId/keyword 过滤） */
    list: protectedProcedure
        .input(categoryListInput)
        .query(({ input }) => categoryService.getList(input ?? {})),

    /** 分类树（公开） */
    tree: publicProcedure.query(() => categoryService.getTree()),

    /** 带文章数量的分类（公开） */
    withCount: publicProcedure.query(() =>
        categoryService.getWithArticleCount()
    ),

    /** 通过 ID 获取分类（公开） */
    byId: publicProcedure
        .input(idInput)
        .query(({ input }) => categoryService.getById(BigInt(input.id))),

    /** 通过 slug 获取分类（公开） */
    bySlug: publicProcedure
        .input(slugInput)
        .query(({ input }) => categoryService.getBySlug(input.slug)),

    /** 创建分类（需登录） */
    create: protectedProcedure
        .input(createCategorySchema)
        .mutation(({ input }) => categoryService.create(input)),

    /** 更新分类（需登录） */
    update: protectedProcedure
        .input(categoryUpdateInput)
        .mutation(({ input }) => {
            const { id, ...dto } = input;
            return categoryService.update(BigInt(id), dto);
        }),

    /** 删除分类（需登录） */
    remove: protectedProcedure
        .input(idInput)
        .mutation(async ({ input }) => {
            await categoryService.delete(BigInt(input.id));
            return { message: "删除成功" };
        }),
});

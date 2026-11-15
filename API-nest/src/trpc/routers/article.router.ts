import { articleService } from "../../services/article.service.js";
import {
    articleListQuerySchema,
    createArticleSchema,
    paginationQuerySchema,
} from "@blog/shared/schema/article";
import { cached, protectedProcedure, publicProcedure, router, adminProcedure } from "../trpc.js";
import { invalidateArticleCache } from "../cache.js";
import { articleUpdateInput, idInput, slugInput } from "../schemas.js";
import { paginated } from "../response.js";

export const articleRouter = router({
    /** 文章列表（含草稿/回收站，需登录） */
    list: protectedProcedure
        .input(articleListQuerySchema)
        .use(cached(60))
        .query(({ input }) => {
            const { page, pageSize, ...query } = input;
            return articleService
                .getList(query, page, pageSize)
                .then((r) => paginated(r.rows, page, pageSize, r.count));
        }),

    /** 已发布文章列表（公开） */
    published: publicProcedure
        .input(paginationQuerySchema)
        .use(cached(60))
        .query(({ input }) => {
            const { page, pageSize } = input;
            return articleService
                .getPublishedList(page, pageSize)
                .then((r) => paginated(r.rows, page, pageSize, r.count));
        }),

    /** 归档数据（公开） */
    archive: publicProcedure
        .use(cached(60))
        .query(() => articleService.getArchive()),

    /** 文章统计（公开） */
    stats: publicProcedure
        .use(cached(60))
        .query(() => articleService.getStats()),

    /** 通过 ID 获取文章详情（公开） */
    byId: publicProcedure
        .input(idInput)
        .use(cached(60))
        .query(({ input }) => articleService.getById(BigInt(input.id))),

    /** 通过 slug 获取文章详情（公开） */
    bySlug: publicProcedure
        .input(slugInput)
        .use(cached(60))
        .query(({ input }) => articleService.getBySlug(input.slug)),

    /** 创建文章（需登录） */
    create: protectedProcedure
        .input(createArticleSchema)
        .mutation(async ({ input, ctx }) => {
            const article = await articleService.create(input, ctx.user.id);
            await invalidateArticleCache();
            return article;
        }),

    /** 更新文章（需登录） */
    update: protectedProcedure
        .input(articleUpdateInput)
        .mutation(async ({ input }) => {
            const { id, ...dto } = input;
            const article = await articleService.update(BigInt(id), dto);
            await invalidateArticleCache();
            return article;
        }),

    /** 删除文章（移至回收站，需登录） */
    remove: protectedProcedure
        .input(idInput)
        .mutation(async ({ input }) => {
            await articleService.delete(BigInt(input.id));
            await invalidateArticleCache();
            return { message: "删除成功" };
        }),

    /** 恢复文章（需登录） */
    restore: protectedProcedure
        .input(idInput)
        .mutation(async ({ input }) => {
            await articleService.restore(BigInt(input.id));
            await invalidateArticleCache();
            return { message: "恢复成功" };
        }),

    /** 彻底删除文章（管理员） */
    forceDelete: adminProcedure
        .input(idInput)
        .mutation(async ({ input }) => {
            await articleService.forceDelete(BigInt(input.id));
            await invalidateArticleCache();
            return { message: "彻底删除成功" };
        }),

    /** 点赞文章（公开） */
    like: publicProcedure
        .input(idInput)
        .mutation(async ({ input }) => {
            await articleService.like(BigInt(input.id));
            await invalidateArticleCache();
            return { message: "点赞成功" };
        }),
});

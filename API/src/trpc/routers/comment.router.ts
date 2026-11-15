import { commentService } from "../../services/comment.service.js";
import {
    commentPaginationQuerySchema,
    createCommentSchema,
    replyCommentSchema,
} from "@blog/shared/schema/comment";
import {
    adminProcedure,
    protectedProcedure,
    publicProcedure,
    router,
} from "../trpc.js";
import {
    commentByArticleInput,
    commentListInput,
    commentUpdateInput,
    idInput,
    positiveInt,
} from "../schemas.js";
import { paginated } from "../response.js";

/** 回复评论：父评论 id + 所属文章 id + 回复内容 */
const replyInput = idInput.extend(replyCommentSchema.shape).extend({
    articleId: positiveInt,
});

export const commentRouter = router({
    /** 评论列表（需登录） */
    list: protectedProcedure
        .input(commentListInput)
        .query(({ input }) => {
            const { page, pageSize, ...query } = input;
            return commentService
                .getList(query, page, pageSize)
                .then((r) => paginated(r.rows, page, pageSize, r.count));
        }),

    /** 某篇文章的已通过评论（公开） */
    byArticle: publicProcedure
        .input(commentByArticleInput)
        .query(({ input }) => {
            const { articleId, page, pageSize } = input;
            return commentService
                .getByArticle(BigInt(articleId), page, pageSize)
                .then((r) => paginated(r.rows, page, pageSize, r.count));
        }),

    /** 待审核评论（管理员） */
    pending: adminProcedure
        .input(commentPaginationQuerySchema)
        .query(({ input }) => {
            const { page, pageSize } = input;
            return commentService
                .getPending(page, pageSize)
                .then((r) => paginated(r.rows, page, pageSize, r.count));
        }),

    /** 发表评论（公开，登录用户会记录 userId） */
    create: publicProcedure
        .input(createCommentSchema)
        .mutation(({ input, ctx }) =>
            commentService.create(
                input,
                ctx.user?.id,
                ctx.ip || "0.0.0.0",
                ctx.userAgent
            )
        ),

    /** 回复评论（公开，登录用户会记录 userId） */
    reply: publicProcedure
        .input(replyInput)
        .mutation(({ input, ctx }) => {
            const { id, ...dto } = input;
            return commentService.reply(
                BigInt(id),
                dto,
                ctx.user?.id,
                ctx.ip || "0.0.0.0",
                ctx.userAgent
            );
        }),

    /** 更新评论（需登录） */
    update: protectedProcedure
        .input(commentUpdateInput)
        .mutation(({ input }) => {
            const { id, ...dto } = input;
            return commentService.update(BigInt(id), dto);
        }),

    /** 审核通过（管理员） */
    approve: adminProcedure
        .input(idInput)
        .mutation(async ({ input }) => {
            await commentService.approve(BigInt(input.id));
            return { message: "审核通过" };
        }),

    /** 审核拒绝（管理员） */
    reject: adminProcedure
        .input(idInput)
        .mutation(async ({ input }) => {
            await commentService.reject(BigInt(input.id));
            return { message: "已拒绝" };
        }),

    /** 删除评论（需登录） */
    remove: protectedProcedure
        .input(idInput)
        .mutation(async ({ input }) => {
            await commentService.delete(BigInt(input.id));
            return { message: "删除成功" };
        }),

    /** 评论统计（管理员） */
    stats: adminProcedure.query(() => commentService.getStats()),
});

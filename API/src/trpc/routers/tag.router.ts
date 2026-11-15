import { tagService } from "../../services/tag.service.js";
import { createTagSchema } from "@blog/shared/schema/tag";
import { protectedProcedure, publicProcedure, router } from "../trpc.js";
import { idInput, slugInput, tagListInput, tagUpdateInput } from "../schemas.js";
import { paginated } from "../response.js";

export const tagRouter = router({
    /** 标签列表（需登录） */
    list: protectedProcedure
        .input(tagListInput)
        .query(({ input }) => {
            const { page, pageSize, ...query } = input;
            return tagService
                .getList(query, page, pageSize)
                .then((r) => paginated(r.rows, page, pageSize, r.count));
        }),

    /** 标签云（公开） */
    cloud: publicProcedure.query(() => tagService.getCloud()),

    /** 通过 ID 获取标签（公开） */
    byId: publicProcedure
        .input(idInput)
        .query(({ input }) => tagService.getById(BigInt(input.id))),

    /** 通过 slug 获取标签（公开） */
    bySlug: publicProcedure
        .input(slugInput)
        .query(({ input }) => tagService.getBySlug(input.slug)),

    /** 创建标签（需登录） */
    create: protectedProcedure
        .input(createTagSchema)
        .mutation(({ input }) => tagService.create(input)),

    /** 更新标签（需登录） */
    update: protectedProcedure
        .input(tagUpdateInput)
        .mutation(({ input }) => {
            const { id, ...dto } = input;
            return tagService.update(BigInt(id), dto);
        }),

    /** 删除标签（需登录） */
    remove: protectedProcedure
        .input(idInput)
        .mutation(async ({ input }) => {
            await tagService.delete(BigInt(input.id));
            return { message: "删除成功" };
        }),
});

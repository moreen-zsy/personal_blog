import { linkService } from "../../services/link.service.js";
import { createLinkSchema } from "@blog/shared/schema/link";
import { protectedProcedure, publicProcedure, router } from "../trpc.js";
import { idInput, linkListInput, linkStatusInput, linkUpdateInput } from "../schemas.js";

export const linkRouter = router({
    /** 友链列表（需登录） */
    list: protectedProcedure
        .input(linkListInput)
        .query(({ input }) => linkService.getList(input ?? {})),

    /** 已启用的友链（公开） */
    enabled: publicProcedure.query(() => linkService.getEnabled()),

    /** 通过 ID 获取友链（需登录） */
    byId: protectedProcedure
        .input(idInput)
        .query(({ input }) => linkService.getById(BigInt(input.id))),

    /** 创建友链（需登录） */
    create: protectedProcedure
        .input(createLinkSchema)
        .mutation(({ input }) => linkService.create(input)),

    /** 更新友链（需登录） */
    update: protectedProcedure
        .input(linkUpdateInput)
        .mutation(({ input }) => {
            const { id, ...dto } = input;
            return linkService.update(BigInt(id), dto);
        }),

    /** 更新友链状态（需登录） */
    updateStatus: protectedProcedure
        .input(linkStatusInput)
        .mutation(async ({ input }) => {
            await linkService.updateStatus(BigInt(input.id), input.status);
            return { message: "状态更新成功" };
        }),

    /** 删除友链（需登录） */
    remove: protectedProcedure
        .input(idInput)
        .mutation(async ({ input }) => {
            await linkService.delete(BigInt(input.id));
            return { message: "删除成功" };
        }),
});

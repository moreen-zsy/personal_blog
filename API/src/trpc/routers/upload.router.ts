import { uploadService } from "../../services/upload.service.js";
import { uploadBatchDeleteSchema } from "@blog/shared/schema/upload";
import { protectedProcedure, router } from "../trpc.js";
import { idInput, uploadCreateInput, uploadListInput } from "../schemas.js";
import { paginated } from "../response.js";

export const uploadRouter = router({
    /** 上传记录列表（需登录） */
    list: protectedProcedure
        .input(uploadListInput)
        .query(({ input }) => {
            const { page, pageSize, ...query } = input;
            return uploadService
                .getList(query, page, pageSize)
                .then((r) => paginated(r.rows, page, pageSize, r.count));
        }),

    /** 上传记录详情（需登录） */
    byId: protectedProcedure
        .input(idInput)
        .query(({ input }) => uploadService.getById(BigInt(input.id))),

    /** 登记上传文件元数据（需登录） */
    create: protectedProcedure
        .input(uploadCreateInput)
        .mutation(({ input }) => uploadService.create(input)),

    /** 批量删除（需登录） */
    removeBatch: protectedProcedure
        .input(uploadBatchDeleteSchema)
        .mutation(async ({ input }) => {
            await uploadService.deleteBatch(input.ids);
            return { message: "批量删除成功" };
        }),

    /** 删除单个上传记录（需登录） */
    remove: protectedProcedure
        .input(idInput)
        .mutation(async ({ input }) => {
            await uploadService.delete(BigInt(input.id));
            return { message: "删除成功" };
        }),
});

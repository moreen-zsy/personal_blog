import { siteConfigService } from "../../services/siteConfig.service.js";
import {
    batchUpdateConfigSchema,
    configKeyParamSchema,
} from "@blog/shared/schema/siteConfig";
import { protectedProcedure, publicProcedure, router } from "../trpc.js";
import { configUpdateInput, configUpsertInput } from "../schemas.js";

export const siteConfigRouter = router({
    /** 全部配置（需登录，返回 key-value 映射） */
    all: protectedProcedure.query(() => siteConfigService.getAll()),

    /** 按 key 获取配置值（需登录） */
    byKey: protectedProcedure
        .input(configKeyParamSchema)
        .query(({ input }) => siteConfigService.getByKey(input.key)),

    /** 站点基础信息（公开） */
    siteInfo: publicProcedure.query(() => siteConfigService.getSiteInfo()),

    /** 分页配置（公开） */
    pageSize: publicProcedure.query(() => siteConfigService.getPageSize()),

    /** 更新配置（需登录） */
    update: protectedProcedure
        .input(configUpdateInput)
        .mutation(async ({ input }) => {
            const { key, ...dto } = input;
            await siteConfigService.update(key, dto);
            return { message: "更新成功" };
        }),

    /** 新增或更新配置（需登录） */
    upsert: protectedProcedure
        .input(configUpsertInput)
        .mutation(({ input }) => {
            const { key, value, description } = input;
            return siteConfigService.upsert(key, value, description);
        }),

    /** 批量更新配置（需登录） */
    batchUpdate: protectedProcedure
        .input(batchUpdateConfigSchema)
        .mutation(async ({ input }) => {
            await siteConfigService.batchUpdate(input);
            return { message: "批量更新成功" };
        }),
});

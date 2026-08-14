import { siteConfigDao } from "../dao/siteConfig.dao.js";
import createHttpError from "http-errors";
import { getOrSet, delCache } from "../utils/cache.js";

export interface UpdateSiteConfigDto {
    configValue: string;
    description?: string;
}

export const siteConfigService = {
    getAll: async () => {
        const configs = await siteConfigDao.findAll();
        // 转换为键值对格式
        const result: Record<string, string> = {};
        configs.forEach((config: any) => {
            result[config.configKey] = config.configValue || "";
        });
        return result;
    },

    getByKey: async (key: string) => {
        const config = await siteConfigDao.findByKey(key);
        if (!config) {
            return null;
        }
        return config.configValue;
    },

    getByKeys: async (keys: string[]) => {
        const configs = await siteConfigDao.findByKeys(keys);
        const result: Record<string, string> = {};
        configs.forEach((config: any) => {
            result[config.configKey] = config.configValue || "";
        });
        return result;
    },

    update: async (key: string, dto: UpdateSiteConfigDto) => {
        const config = await siteConfigDao.findByKey(key);
        if (!config) {
            throw createHttpError(404, "配置项不存在", {
                code: "CONFIG_NOT_FOUND",
            });
        }
        await siteConfigDao.updateByKey(key, dto.configValue);
        if (dto.description) {
            await siteConfigDao.update(config.id, {
                description: dto.description,
            });
        }
        await delCache("config:siteInfo", "config:pageSize");
    },

    upsert: async (key: string, value: string, description?: string) => {
        const result = await siteConfigDao.upsert(key, value, description);
        await delCache("config:siteInfo", "config:pageSize");
        return result;
    },

    batchUpdate: async (configs: Record<string, string>) => {
        for (const [key, value] of Object.entries(configs)) {
            await siteConfigDao.upsert(key, value);
        }
        await delCache("config:siteInfo", "config:pageSize");
    },

    // 获取站点基础信息
    getSiteInfo: async () => {
        const keys = [
            "site_name",
            "site_description",
            "site_logo",
            "site_favicon",
            "site_icp",
            "seo_keywords",
            "seo_description",
        ];
        return getOrSet("config:siteInfo", async () => {
            return siteConfigService.getByKeys(keys);
        });
    },

    // 获取分页配置
    getPageSize: async () => {
        return getOrSet("config:pageSize", async () => {
            return siteConfigService._getPageSizeFromDb();
        });
    },

    // 分页配置的实际 DB 查询（供缓存 factory 使用）
    _getPageSizeFromDb: async () => {
        const articlePageSize =
            await siteConfigService.getByKey("article_page_size");
        const commentPageSize =
            await siteConfigService.getByKey("comment_page_size");
        return {
            article: parseInt(articlePageSize || "10", 10),
            comment: parseInt(commentPageSize || "20", 10),
        };
    },
};

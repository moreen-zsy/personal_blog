import { siteConfigDao } from "../dao/siteConfig.dao.js";
import { AppError } from "../middlewares/error.js";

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
      throw new AppError(404, "CONFIG_NOT_FOUND", "配置项不存在");
    }
    await siteConfigDao.updateByKey(key, dto.configValue);
    if (dto.description) {
      await siteConfigDao.update(config.id, { description: dto.description });
    }
  },

  upsert: async (key: string, value: string, description?: string) => {
    return siteConfigDao.upsert(key, value, description);
  },

  batchUpdate: async (configs: Record<string, string>) => {
    for (const [key, value] of Object.entries(configs)) {
      await siteConfigDao.upsert(key, value);
    }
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
    return siteConfigService.getByKeys(keys);
  },

  // 获取分页配置
  getPageSize: async () => {
    const articlePageSize = await siteConfigService.getByKey("article_page_size");
    const commentPageSize = await siteConfigService.getByKey("comment_page_size");
    return {
      article: parseInt(articlePageSize || "10", 10),
      comment: parseInt(commentPageSize || "20", 10),
    };
  },
};

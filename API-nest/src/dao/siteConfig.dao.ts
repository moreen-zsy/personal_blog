import db from "../models/index.cjs";

const { SiteConfig } = db;

export const siteConfigDao = {
  findById: (id: number | bigint) => SiteConfig.findByPk(id),

  findByKey: (configKey: string) =>
    SiteConfig.findOne({ where: { configKey } }),

  findAll: () =>
    SiteConfig.findAll({
      order: [["createdAt", "DESC"]],
    }),

  findByKeys: (keys: string[]) =>
    SiteConfig.findAll({
      where: { configKey: keys },
    }),

  create: (data: any) => SiteConfig.create(data),

  update: (id: number | bigint, data: any) =>
    SiteConfig.update(data, { where: { id } }),

  updateByKey: (configKey: string, configValue: string) =>
    SiteConfig.update(
      { configValue },
      { where: { configKey } }
    ),

  upsert: async (configKey: string, configValue: string, description?: string) => {
    const [config, created] = await SiteConfig.findOrCreate({
      where: { configKey },
      defaults: { configKey, configValue, description },
    });
    if (!created) {
      await config.update({ configValue, description });
    }
    return config;
  },

  deleteById: (id: number | bigint) =>
    SiteConfig.destroy({ where: { id } }),

  deleteByKey: (configKey: string) =>
    SiteConfig.destroy({ where: { configKey } }),
};

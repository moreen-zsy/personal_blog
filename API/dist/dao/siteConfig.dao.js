import db from "../models/index.cjs";
const { SiteConfig } = db;
export const siteConfigDao = {
    findById: (id) => SiteConfig.findByPk(id),
    findByKey: (configKey) => SiteConfig.findOne({ where: { configKey } }),
    findAll: () => SiteConfig.findAll({
        order: [["createdAt", "DESC"]],
    }),
    findByKeys: (keys) => SiteConfig.findAll({
        where: { configKey: keys },
    }),
    create: (data) => SiteConfig.create(data),
    update: (id, data) => SiteConfig.update(data, { where: { id } }),
    updateByKey: (configKey, configValue) => SiteConfig.update({ configValue }, { where: { configKey } }),
    upsert: async (configKey, configValue, description) => {
        const [config, created] = await SiteConfig.findOrCreate({
            where: { configKey },
            defaults: { configKey, configValue, description },
        });
        if (!created) {
            await config.update({ configValue, description });
        }
        return config;
    },
    deleteById: (id) => SiteConfig.destroy({ where: { id } }),
    deleteByKey: (configKey) => SiteConfig.destroy({ where: { configKey } }),
};

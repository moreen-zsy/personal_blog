import { DataTypes, Model } from "sequelize";
export default function (sequelize) {
    class SiteConfig extends Model {
    }
    SiteConfig.init({
        id: {
            type: DataTypes.BIGINT.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        configKey: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true,
            field: "config_key",
        },
        configValue: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: "config_value",
        },
        description: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
            field: "created_at",
        },
        updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
            field: "updated_at",
        },
    }, {
        sequelize,
        modelName: "SiteConfig",
        tableName: "site_configs",
        timestamps: true,
        underscored: true,
        indexes: [
            { unique: true, fields: ["config_key"], name: "uk_config_key" },
        ],
    });
    return SiteConfig;
}

import { DataTypes, Model } from "sequelize";
export default function (sequelize) {
    class User extends Model {
        static associate(models) {
            User.hasMany(models.Article, {
                foreignKey: "authorId",
                as: "articles",
            });
            User.hasMany(models.Comment, {
                foreignKey: "userId",
                as: "comments",
            });
            User.hasMany(models.Upload, {
                foreignKey: "userId",
                as: "uploads",
            });
        }
    }
    User.init({
        id: {
            type: DataTypes.BIGINT.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        username: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
        },
        password: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        nickname: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },
        email: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
        avatar: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        bio: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        role: {
            type: DataTypes.TINYINT,
            allowNull: false,
            defaultValue: 1,
            comment: "0-管理员, 1-普通用户",
        },
        status: {
            type: DataTypes.TINYINT,
            allowNull: false,
            defaultValue: 1,
            comment: "0-禁用, 1-正常",
        },
        lastLoginAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: "last_login_at",
        },
        lastLoginIp: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: "last_login_ip",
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
        modelName: "User",
        tableName: "users",
        timestamps: true,
        underscored: true,
        indexes: [
            { unique: true, fields: ["username"], name: "uk_username" },
            { fields: ["email"], name: "idx_email" },
            { fields: ["status"], name: "idx_status" },
        ],
    });
    return User;
}

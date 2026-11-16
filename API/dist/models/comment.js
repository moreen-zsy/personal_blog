import { DataTypes, Model } from "sequelize";
export default function (sequelize) {
    class Comment extends Model {
        static associate(models) {
            Comment.belongsTo(models.Article, {
                foreignKey: "articleId",
                as: "article",
            });
            Comment.belongsTo(models.User, {
                foreignKey: "userId",
                as: "user",
            });
            Comment.belongsTo(models.Comment, {
                foreignKey: "parentId",
                as: "parent",
            });
            Comment.hasMany(models.Comment, {
                foreignKey: "parentId",
                as: "replies",
            });
        }
    }
    Comment.init({
        id: {
            type: DataTypes.BIGINT.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        articleId: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: false,
            field: "article_id",
        },
        parentId: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: true,
            field: "parent_id",
        },
        userId: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: true,
            field: "user_id",
        },
        nickname: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },
        email: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
        website: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        ipAddress: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: "ip_address",
        },
        userAgent: {
            type: DataTypes.STRING(255),
            allowNull: true,
            field: "user_agent",
        },
        status: {
            type: DataTypes.TINYINT,
            allowNull: false,
            defaultValue: 0,
            comment: "0-待审核, 1-通过, 2-拒绝",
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
        modelName: "Comment",
        tableName: "comments",
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ["article_id"], name: "idx_article_id" },
            { fields: ["parent_id"], name: "idx_parent_id" },
            { fields: ["user_id"], name: "idx_user_id" },
            { fields: ["status"], name: "idx_status" },
            { fields: ["created_at"], name: "idx_created_at" },
        ],
    });
    return Comment;
}

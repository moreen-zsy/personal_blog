import { DataTypes, Model } from "sequelize";
export default function (sequelize) {
    class ArticleTag extends Model {
    }
    ArticleTag.init({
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
        tagId: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: false,
            field: "tag_id",
        },
        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
            field: "created_at",
        },
    }, {
        sequelize,
        modelName: "ArticleTag",
        tableName: "article_tags",
        timestamps: true,
        underscored: true,
        indexes: [
            {
                unique: true,
                fields: ["article_id", "tag_id"],
                name: "uk_article_tag",
            },
            { fields: ["tag_id"], name: "idx_tag_id" },
        ],
    });
    return ArticleTag;
}

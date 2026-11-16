import { DataTypes, Model } from "sequelize";
export default function (sequelize) {
    class Tag extends Model {
        static associate(models) {
            Tag.belongsToMany(models.Article, {
                through: "article_tags",
                foreignKey: "tagId",
                otherKey: "articleId",
                as: "articles",
            });
        }
    }
    Tag.init({
        id: {
            type: DataTypes.BIGINT.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
        },
        slug: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
        },
        color: {
            type: DataTypes.STRING(20),
            allowNull: true,
        },
        articleCount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: "article_count",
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
        modelName: "Tag",
        tableName: "tags",
        timestamps: true,
        underscored: true,
        indexes: [
            { unique: true, fields: ["name"], name: "uk_name" },
            { unique: true, fields: ["slug"], name: "uk_slug" },
        ],
    });
    return Tag;
}

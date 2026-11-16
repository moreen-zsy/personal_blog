import { DataTypes, Model } from "sequelize";
export default function (sequelize) {
    class Article extends Model {
        static associate(models) {
            Article.belongsTo(models.User, {
                foreignKey: "authorId",
                as: "author",
            });
            Article.belongsTo(models.Category, {
                foreignKey: "categoryId",
                as: "category",
            });
            Article.hasMany(models.Comment, {
                foreignKey: "articleId",
                as: "comments",
            });
            Article.belongsToMany(models.Tag, {
                through: "article_tags",
                foreignKey: "articleId",
                otherKey: "tagId",
                as: "tags",
            });
        }
    }
    Article.init({
        id: {
            type: DataTypes.BIGINT.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        title: {
            type: DataTypes.STRING(200),
            allowNull: false,
        },
        slug: {
            type: DataTypes.STRING(200),
            allowNull: false,
            unique: true,
        },
        summary: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        content: {
            type: DataTypes.TEXT("long"),
            allowNull: false,
        },
        htmlContent: {
            type: DataTypes.TEXT("long"),
            allowNull: true,
            field: "html_content",
        },
        coverImage: {
            type: DataTypes.STRING(255),
            allowNull: true,
            field: "cover_image",
        },
        categoryId: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: true,
            field: "category_id",
        },
        authorId: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: false,
            field: "author_id",
        },
        viewCount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: "view_count",
        },
        likeCount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: "like_count",
        },
        commentCount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: "comment_count",
        },
        isTop: {
            type: DataTypes.TINYINT,
            allowNull: false,
            defaultValue: 0,
            field: "is_top",
            comment: "0-否, 1-是",
        },
        isRecommend: {
            type: DataTypes.TINYINT,
            allowNull: false,
            defaultValue: 0,
            field: "is_recommend",
            comment: "0-否, 1-是",
        },
        status: {
            type: DataTypes.TINYINT,
            allowNull: false,
            defaultValue: 1,
            comment: "0-草稿, 1-已发布, 2-回收站",
        },
        publishedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: "published_at",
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
        modelName: "Article",
        tableName: "articles",
        timestamps: true,
        underscored: true,
        indexes: [
            { unique: true, fields: ["slug"], name: "uk_slug" },
            { fields: ["category_id"], name: "idx_category_id" },
            { fields: ["author_id"], name: "idx_author_id" },
            { fields: ["status"], name: "idx_status" },
            { fields: ["is_top"], name: "idx_is_top" },
            { fields: ["is_recommend"], name: "idx_is_recommend" },
            { fields: ["published_at"], name: "idx_published_at" },
        ],
    });
    return Article;
}

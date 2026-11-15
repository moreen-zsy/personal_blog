import { DataTypes, Model, Sequelize } from "sequelize";

export default function (sequelize: Sequelize) {
  class ArticleTag extends Model {
    declare id: bigint;
    declare articleId: bigint;
    declare tagId: bigint;
    declare createdAt: Date;
  }

  ArticleTag.init(
    {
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
    },
    {
      sequelize,
      modelName: "ArticleTag",
      tableName: "article_tags",
      timestamps: true,
      createdAt: "createdAt",
      updatedAt: false,
      underscored: true,
      indexes: [
        {
          unique: true,
          fields: ["article_id", "tag_id"],
          name: "uk_article_tag",
        },
        { fields: ["tag_id"], name: "idx_tag_id" },
      ],
    }
  );

  return ArticleTag;
}

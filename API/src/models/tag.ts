import { DataTypes, Model, ModelStatic, Sequelize } from "sequelize";

export default function (sequelize: Sequelize) {
  class Tag extends Model {
    declare id: bigint;
    declare name: string;
    declare slug: string;
    declare color: string | null;
    declare categoryId: bigint | null;
    declare articleCount: number;
    declare createdAt: Date;
    declare updatedAt: Date;

    static associate(models: Record<string, ModelStatic<Model>>) {
      Tag.belongsToMany(models.Article as ModelStatic<Model>, {
        through: "article_tags",
        foreignKey: "tagId",
        otherKey: "articleId",
        as: "articles",
      });
      Tag.belongsTo(models.Category as ModelStatic<Model>, {
        foreignKey: "categoryId",
        as: "category",
      });
    }
  }

  Tag.init(
    {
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
      categoryId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        field: "category_id",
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
    },
    {
      sequelize,
      modelName: "Tag",
      tableName: "tags",
      timestamps: true,
      underscored: true,
      indexes: [
        { unique: true, fields: ["name"], name: "uk_name" },
        { unique: true, fields: ["slug"], name: "uk_slug" },
      ],
    }
  );

  return Tag;
}

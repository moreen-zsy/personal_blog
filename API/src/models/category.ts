import { DataTypes, Model, ModelStatic, Sequelize } from "sequelize";

export default function (sequelize: Sequelize) {
  class Category extends Model {
    declare id: bigint;
    declare name: string;
    declare slug: string;
    declare description: string | null;
    declare icon: string | null;
    declare sortOrder: number;
    declare articleCount: number;
    declare parentId: bigint | null;
    declare createdAt: Date;
    declare updatedAt: Date;

    static associate(models: Record<string, ModelStatic<Model>>) {
      Category.hasMany(models.Article as ModelStatic<Model>, {
        foreignKey: "categoryId",
        as: "articles",
      });
      Category.belongsTo(models.Category as ModelStatic<Model>, {
        foreignKey: "parentId",
        as: "parent",
      });
      Category.hasMany(models.Category as ModelStatic<Model>, {
        foreignKey: "parentId",
        as: "children",
      });
      Category.hasMany(models.Tag as ModelStatic<Model>, {
        foreignKey: "categoryId",
        as: "tags",
      });
    }
  }

  Category.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      slug: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },
      description: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      icon: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: "sort_order",
      },
      articleCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: "article_count",
      },
      parentId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        field: "parent_id",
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
      modelName: "Category",
      tableName: "categories",
      timestamps: true,
      underscored: true,
      indexes: [
        { unique: true, fields: ["slug"], name: "uk_slug" },
        { fields: ["parent_id"], name: "idx_parent_id" },
        { fields: ["sort_order"], name: "idx_sort_order" },
      ],
    }
  );

  return Category;
}

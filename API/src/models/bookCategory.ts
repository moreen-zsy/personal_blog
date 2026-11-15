import { DataTypes, Model, ModelStatic, Sequelize } from "sequelize";

export default function (sequelize: Sequelize) {
  class BookCategory extends Model {
    declare id: bigint;
    declare name: string;
    declare slug: string;
    declare description: string | null;
    declare sortOrder: number;
    declare bookCount: number;
    declare createdAt: Date;
    declare updatedAt: Date;

    static associate(models: Record<string, ModelStatic<Model>>) {
      BookCategory.hasMany(models.Book as ModelStatic<Model>, {
        foreignKey: "categoryId",
        as: "books",
      });
    }
  }

  BookCategory.init(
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
      sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: "sort_order",
      },
      bookCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "book_count",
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
      modelName: "BookCategory",
      tableName: "book_categories",
      timestamps: true,
      underscored: true,
      indexes: [
        { unique: true, fields: ["slug"], name: "uk_book_categories_slug" },
        { fields: ["sort_order"], name: "idx_book_categories_sort" },
      ],
    }
  );

  return BookCategory;
}

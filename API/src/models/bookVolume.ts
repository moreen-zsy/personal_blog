import { DataTypes, Model, ModelStatic, Sequelize } from "sequelize";

export default function (sequelize: Sequelize) {
  class BookVolume extends Model {
    declare id: bigint;
    declare bookId: bigint;
    declare title: string;
    declare sortOrder: number;
    declare createdAt: Date;

    static associate(models: Record<string, ModelStatic<Model>>) {
      BookVolume.belongsTo(models.Book as ModelStatic<Model>, {
        foreignKey: "bookId",
        as: "book",
      });
      BookVolume.hasMany(models.BookChapter as ModelStatic<Model>, {
        foreignKey: "volumeId",
        as: "chapters",
      });
    }
  }

  BookVolume.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      bookId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        field: "book_id",
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
      },
      sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: "sort_order",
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
      modelName: "BookVolume",
      tableName: "book_volumes",
      timestamps: true,
      createdAt: "createdAt",
      updatedAt: false,
      underscored: true,
      indexes: [{ fields: ["book_id", "sort_order"], name: "idx_volumes_book_sort" }],
    }
  );

  return BookVolume;
}

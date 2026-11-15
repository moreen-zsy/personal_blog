import { DataTypes, Model, ModelStatic, Sequelize } from "sequelize";

export default function (sequelize: Sequelize) {
  class UserBookShelf extends Model {
    declare id: bigint;
    declare userId: bigint;
    declare bookId: bigint;
    declare readingStatus: number | null;
    declare rating: number | null;
    declare lastChapterId: bigint | null;
    declare progress: number | null;
    declare createdAt: Date;
    declare updatedAt: Date;

    static associate(models: Record<string, ModelStatic<Model>>) {
      UserBookShelf.belongsTo(models.User as ModelStatic<Model>, {
        foreignKey: "userId",
        as: "user",
      });
      UserBookShelf.belongsTo(models.Book as ModelStatic<Model>, {
        foreignKey: "bookId",
        as: "book",
      });
    }
  }

  UserBookShelf.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        field: "user_id",
      },
      bookId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        field: "book_id",
      },
      readingStatus: {
        type: DataTypes.TINYINT,
        allowNull: true,
        field: "reading_status",
        comment: "0-想读, 1-在读, 2-读完",
      },
      rating: {
        type: DataTypes.DECIMAL(3, 1),
        allowNull: true,
        comment: "0.0-10.0",
      },
      lastChapterId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        field: "last_chapter_id",
      },
      progress: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: true,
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
      modelName: "UserBookShelf",
      tableName: "user_book_shelves",
      timestamps: true,
      underscored: true,
      indexes: [
        { unique: true, fields: ["user_id", "book_id"], name: "uk_shelf_user_book" },
        { fields: ["book_id"], name: "idx_shelf_book" },
      ],
    }
  );

  return UserBookShelf;
}

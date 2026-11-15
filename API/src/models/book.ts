import { DataTypes, Model, ModelStatic, Sequelize } from "sequelize";

export default function (sequelize: Sequelize) {
  class Book extends Model {
    declare id: bigint;
    declare ownerId: bigint;
    declare categoryId: bigint | null;
    declare title: string;
    declare slug: string;
    declare author: string | null;
    declare summary: string | null;
    declare coverColor: number;
    declare coverImage: string | null;
    declare source: string;
    declare sourcePath: string | null;
    declare volumeCount: number;
    declare chapterCount: number;
    declare wordCount: number;
    declare viewCount: number;
    declare likeCount: number;
    declare favoriteCount: number;
    declare status: number;
    declare publishedAt: Date | null;
    declare createdAt: Date;
    declare updatedAt: Date;

    static associate(models: Record<string, ModelStatic<Model>>) {
      Book.belongsTo(models.User as ModelStatic<Model>, {
        foreignKey: "ownerId",
        as: "owner",
      });
      Book.belongsTo(models.BookCategory as ModelStatic<Model>, {
        foreignKey: "categoryId",
        as: "category",
      });
      Book.hasMany(models.BookVolume as ModelStatic<Model>, {
        foreignKey: "bookId",
        as: "volumes",
      });
      Book.hasMany(models.BookChapter as ModelStatic<Model>, {
        foreignKey: "bookId",
        as: "chapters",
      });
      Book.hasMany(models.UserBookShelf as ModelStatic<Model>, {
        foreignKey: "bookId",
        as: "shelves",
      });
    }
  }

  Book.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      ownerId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        field: "owner_id",
      },
      categoryId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        field: "category_id",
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
      author: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      summary: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      coverColor: {
        type: DataTypes.TINYINT.UNSIGNED,
        allowNull: false,
        defaultValue: 1,
        field: "cover_color",
        comment: "封面色块 1-6",
      },
      coverImage: {
        type: DataTypes.STRING(255),
        allowNull: true,
        field: "cover_image",
      },
      source: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "md_upload",
        comment: "md_upload / manual",
      },
      sourcePath: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: "source_path",
      },
      volumeCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "volume_count",
      },
      chapterCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "chapter_count",
      },
      wordCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "word_count",
      },
      viewCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "view_count",
      },
      likeCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "like_count",
      },
      favoriteCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "favorite_count",
      },
      status: {
        type: DataTypes.TINYINT,
        allowNull: false,
        defaultValue: 1,
        comment: "0-草稿, 1-公开, 2-回收站",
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
    },
    {
      sequelize,
      modelName: "Book",
      tableName: "books",
      timestamps: true,
      underscored: true,
      indexes: [
        { unique: true, fields: ["slug"], name: "uk_books_slug" },
        { fields: ["status", "published_at"], name: "idx_books_status_published" },
        { fields: ["status", "like_count"], name: "idx_books_status_like" },
        { fields: ["status", "favorite_count"], name: "idx_books_status_fav" },
        { fields: ["status", "view_count"], name: "idx_books_status_view" },
        { fields: ["owner_id"], name: "idx_books_owner" },
      ],
    }
  );

  return Book;
}

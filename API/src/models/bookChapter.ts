import { DataTypes, Model, ModelStatic, Sequelize } from "sequelize";

export interface ChapterHeading {
  level: number;
  text: string;
  anchor: string;
}

export default function (sequelize: Sequelize) {
  class BookChapter extends Model {
    declare id: bigint;
    declare bookId: bigint;
    declare volumeId: bigint | null;
    declare title: string;
    declare slug: string;
    declare fileName: string;
    declare relativePath: string;
    declare sortOrder: number;
    declare content: string;
    declare htmlContent: string;
    declare headings: ChapterHeading[] | null;
    declare wordCount: number;
    declare createdAt: Date;
    declare updatedAt: Date;

    static associate(models: Record<string, ModelStatic<Model>>) {
      BookChapter.belongsTo(models.Book as ModelStatic<Model>, {
        foreignKey: "bookId",
        as: "book",
      });
      BookChapter.belongsTo(models.BookVolume as ModelStatic<Model>, {
        foreignKey: "volumeId",
        as: "volume",
      });
    }
  }

  BookChapter.init(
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
      volumeId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        field: "volume_id",
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
      },
      slug: {
        type: DataTypes.STRING(200),
        allowNull: false,
      },
      fileName: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: "file_name",
      },
      relativePath: {
        type: DataTypes.STRING(500),
        allowNull: false,
        field: "relative_path",
      },
      sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: "sort_order",
        comment: "全书阅读顺序，从 0 递增",
      },
      content: {
        type: DataTypes.TEXT("long"),
        allowNull: false,
      },
      htmlContent: {
        type: DataTypes.TEXT("long"),
        allowNull: false,
        field: "html_content",
      },
      headings: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: "[{level,text,anchor}]",
      },
      wordCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "word_count",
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
      modelName: "BookChapter",
      tableName: "book_chapters",
      timestamps: true,
      underscored: true,
      indexes: [
        { unique: true, fields: ["book_id", "slug"], name: "uk_chapters_book_slug" },
        { fields: ["book_id", "sort_order"], name: "idx_chapters_book_sort" },
        { fields: ["book_id", "volume_id"], name: "idx_chapters_book_volume" },
      ],
    }
  );

  return BookChapter;
}

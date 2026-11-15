import { DataTypes, Model, ModelStatic, Sequelize } from "sequelize";

export default function (sequelize: Sequelize) {
  class Comment extends Model {
    declare id: bigint;
    declare articleId: bigint;
    declare parentId: bigint | null;
    declare userId: bigint | null;
    declare nickname: string | null;
    declare email: string | null;
    declare website: string | null;
    declare content: string;
    declare ipAddress: string | null;
    declare userAgent: string | null;
    declare status: number;
    declare createdAt: Date;
    declare updatedAt: Date;

    static associate(models: Record<string, ModelStatic<Model>>) {
      Comment.belongsTo(models.Article as ModelStatic<Model>, {
        foreignKey: "articleId",
        as: "article",
      });
      Comment.belongsTo(models.User as ModelStatic<Model>, {
        foreignKey: "userId",
        as: "user",
      });
      Comment.belongsTo(models.Comment as ModelStatic<Model>, {
        foreignKey: "parentId",
        as: "parent",
      });
      Comment.hasMany(models.Comment as ModelStatic<Model>, {
        foreignKey: "parentId",
        as: "replies",
      });
    }
  }

  Comment.init(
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
      parentId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        field: "parent_id",
      },
      userId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        field: "user_id",
      },
      nickname: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      email: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      website: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      content: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      ipAddress: {
        type: DataTypes.STRING(50),
        allowNull: true,
        field: "ip_address",
      },
      userAgent: {
        type: DataTypes.STRING(255),
        allowNull: true,
        field: "user_agent",
      },
      status: {
        type: DataTypes.TINYINT,
        allowNull: false,
        defaultValue: 0,
        comment: "0-待审核, 1-通过, 2-拒绝",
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
      modelName: "Comment",
      tableName: "comments",
      timestamps: true,
      underscored: true,
      indexes: [
        { fields: ["article_id"], name: "idx_article_id" },
        { fields: ["parent_id"], name: "idx_parent_id" },
        { fields: ["user_id"], name: "idx_user_id" },
        { fields: ["status"], name: "idx_status" },
        { fields: ["created_at"], name: "idx_created_at" },
      ],
    }
  );

  return Comment;
}

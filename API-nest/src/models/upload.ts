import { DataTypes, Model, ModelStatic, Sequelize } from "sequelize";

export default function (sequelize: Sequelize) {
  class Upload extends Model {
    declare id: bigint;
    declare originalName: string;
    declare fileName: string;
    declare filePath: string;
    declare fileUrl: string;
    declare fileType: string | null;
    declare fileSize: bigint;
    declare extension: string | null;
    declare module: string | null;
    declare userId: bigint | null;
    declare createdAt: Date;

    static associate(models: Record<string, ModelStatic<Model>>) {
      Upload.belongsTo(models.User as ModelStatic<Model>, {
        foreignKey: "userId",
        as: "user",
      });
    }
  }

  Upload.init(
    {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      originalName: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: "original_name",
      },
      fileName: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: "file_name",
      },
      filePath: {
        type: DataTypes.STRING(500),
        allowNull: false,
        field: "file_path",
      },
      fileUrl: {
        type: DataTypes.STRING(500),
        allowNull: false,
        field: "file_url",
      },
      fileType: {
        type: DataTypes.STRING(50),
        allowNull: true,
        field: "file_type",
      },
      fileSize: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "file_size",
      },
      extension: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      module: {
        type: DataTypes.STRING(50),
        allowNull: true,
        comment: "article/avatar/site",
      },
      userId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        field: "user_id",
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
      modelName: "Upload",
      tableName: "uploads",
      timestamps: true,
      underscored: true,
      indexes: [
        { fields: ["module"], name: "idx_module" },
        { fields: ["user_id"], name: "idx_user_id" },
        { fields: ["created_at"], name: "idx_created_at" },
      ],
    }
  );

  return Upload;
}

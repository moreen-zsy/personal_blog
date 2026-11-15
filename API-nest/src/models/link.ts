import { DataTypes, Model, Sequelize } from "sequelize";

export default function (sequelize: Sequelize) {
  class Link extends Model {
    declare id: bigint;
    declare name: string;
    declare url: string;
    declare logo: string | null;
    declare description: string | null;
    declare sortOrder: number;
    declare status: number;
    declare createdAt: Date;
    declare updatedAt: Date;
  }

  Link.init(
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
      url: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      logo: {
        type: DataTypes.STRING(255),
        allowNull: true,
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
      status: {
        type: DataTypes.TINYINT,
        allowNull: false,
        defaultValue: 1,
        comment: "0-禁用, 1-启用",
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
      modelName: "Link",
      tableName: "links",
      timestamps: true,
      underscored: true,
      indexes: [
        { fields: ["status"], name: "idx_status" },
        { fields: ["sort_order"], name: "idx_sort_order" },
      ],
    }
  );

  return Link;
}

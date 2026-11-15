import { DataTypes, Model, ModelStatic, Sequelize } from "sequelize";

export default function (sequelize: Sequelize) {
  class UserInteraction extends Model {
    declare id: bigint;
    declare userId: bigint;
    declare targetType: string;
    declare targetId: bigint;
    declare actionType: string;
    declare createdAt: Date;

    static associate(models: Record<string, ModelStatic<Model>>) {
      UserInteraction.belongsTo(models.User as ModelStatic<Model>, {
        foreignKey: "userId",
        as: "user",
      });
    }
  }

  UserInteraction.init(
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
      targetType: {
        type: DataTypes.STRING(16),
        allowNull: false,
        field: "target_type",
        comment: "article / book",
      },
      targetId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        field: "target_id",
      },
      actionType: {
        type: DataTypes.STRING(16),
        allowNull: false,
        field: "action_type",
        comment: "like / favorite",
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
      modelName: "UserInteraction",
      tableName: "user_interactions",
      timestamps: true,
      createdAt: "createdAt",
      updatedAt: false,
      underscored: true,
      indexes: [
        {
          unique: true,
          fields: ["user_id", "target_type", "target_id", "action_type"],
          name: "uk_interaction",
        },
        {
          fields: ["target_type", "target_id", "action_type"],
          name: "idx_interaction_target",
        },
        { fields: ["user_id", "target_type", "created_at"], name: "idx_interaction_user" },
      ],
    }
  );

  return UserInteraction;
}

"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("user_interactions", {
      id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: "users", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      target_type: {
        type: Sequelize.STRING(16),
        allowNull: false,
        comment: "article / book",
      },
      target_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
      },
      action_type: {
        type: Sequelize.STRING(16),
        allowNull: false,
        comment: "like / favorite",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex(
      "user_interactions",
      ["user_id", "target_type", "target_id", "action_type"],
      { name: "uk_interaction", unique: true }
    );
    await queryInterface.addIndex(
      "user_interactions",
      ["target_type", "target_id", "action_type"],
      { name: "idx_interaction_target" }
    );
    await queryInterface.addIndex(
      "user_interactions",
      ["user_id", "target_type", "created_at"],
      { name: "idx_interaction_user" }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("user_interactions");
  },
};

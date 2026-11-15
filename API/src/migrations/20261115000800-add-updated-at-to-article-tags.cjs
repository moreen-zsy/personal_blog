"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable("article_tags");
    if (!table.updated_at) {
      await queryInterface.addColumn("article_tags", "updated_at", {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        after: "created_at",
      });
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable("article_tags");
    if (table.updated_at) {
      await queryInterface.removeColumn("article_tags", "updated_at");
    }
  },
};

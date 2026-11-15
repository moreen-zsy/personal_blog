"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("articles", "favorite_count", {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      after: "like_count",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("articles", "favorite_count");
  },
};

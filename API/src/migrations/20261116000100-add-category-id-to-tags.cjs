"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("tags", "category_id", {
      type: Sequelize.BIGINT.UNSIGNED,
      allowNull: true,
      after: "color",
    });

    await queryInterface.addIndex("tags", ["category_id"], {
      name: "idx_tags_category_id",
    });

    await queryInterface.addConstraint("tags", {
      fields: ["category_id"],
      type: "foreign key",
      name: "fk_tags_category",
      references: { table: "categories", field: "id" },
      onDelete: "SET NULL",
      onUpdate: "CASCADE",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint("tags", "fk_tags_category");
    await queryInterface.removeIndex("tags", "idx_tags_category_id");
    await queryInterface.removeColumn("tags", "category_id");
  },
};

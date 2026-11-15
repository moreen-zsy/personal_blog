"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("book_categories", {
      id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      name: { type: Sequelize.STRING(50), allowNull: false },
      slug: { type: Sequelize.STRING(50), allowNull: false },
      description: { type: Sequelize.STRING(255), allowNull: true },
      sort_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      book_count: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("book_categories", ["slug"], {
      name: "uk_book_categories_slug",
      unique: true,
    });
    await queryInterface.addIndex("book_categories", ["sort_order"], {
      name: "idx_book_categories_sort",
    });

    await queryInterface.addColumn("books", "category_id", {
      type: Sequelize.BIGINT.UNSIGNED,
      allowNull: true,
      after: "owner_id",
    });
    await queryInterface.addIndex("books", ["category_id"], {
      name: "idx_books_category",
    });
    await queryInterface.addConstraint("books", {
      fields: ["category_id"],
      type: "foreign key",
      name: "fk_books_category",
      references: { table: "book_categories", field: "id" },
      onDelete: "SET NULL",
      onUpdate: "CASCADE",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint("books", "fk_books_category");
    await queryInterface.removeIndex("books", "idx_books_category");
    await queryInterface.removeColumn("books", "category_id");
    await queryInterface.dropTable("book_categories");
  },
};

"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("user_book_shelves", {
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
      book_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: "books", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      reading_status: {
        type: Sequelize.TINYINT,
        allowNull: true,
        comment: "0-想读, 1-在读, 2-读完",
      },
      rating: {
        type: Sequelize.DECIMAL(3, 1),
        allowNull: true,
        comment: "0.0-10.0",
      },
      last_chapter_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
      },
      progress: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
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

    await queryInterface.addIndex("user_book_shelves", ["user_id", "book_id"], {
      name: "uk_shelf_user_book",
      unique: true,
    });
    await queryInterface.addIndex("user_book_shelves", ["book_id"], {
      name: "idx_shelf_book",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("user_book_shelves");
  },
};

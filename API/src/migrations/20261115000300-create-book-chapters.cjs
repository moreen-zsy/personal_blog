"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("book_chapters", {
      id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      book_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: "books", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      volume_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: "book_volumes", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      title: { type: Sequelize.STRING(200), allowNull: false },
      slug: { type: Sequelize.STRING(200), allowNull: false },
      file_name: { type: Sequelize.STRING(255), allowNull: false },
      relative_path: { type: Sequelize.STRING(500), allowNull: false },
      sort_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: "全书阅读顺序，从 0 递增",
      },
      content: { type: Sequelize.TEXT("long"), allowNull: false },
      html_content: { type: Sequelize.TEXT("long"), allowNull: false },
      headings: { type: Sequelize.JSON, allowNull: true },
      word_count: {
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

    await queryInterface.addIndex("book_chapters", ["book_id", "slug"], {
      name: "uk_chapters_book_slug",
      unique: true,
    });
    await queryInterface.addIndex("book_chapters", ["book_id", "sort_order"], {
      name: "idx_chapters_book_sort",
    });
    await queryInterface.addIndex("book_chapters", ["book_id", "volume_id"], {
      name: "idx_chapters_book_volume",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("book_chapters");
  },
};

"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("books", {
      id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      owner_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
      },
      title: { type: Sequelize.STRING(200), allowNull: false },
      slug: { type: Sequelize.STRING(200), allowNull: false },
      author: { type: Sequelize.STRING(100), allowNull: true },
      summary: { type: Sequelize.STRING(500), allowNull: true },
      cover_color: {
        type: Sequelize.TINYINT.UNSIGNED,
        allowNull: false,
        defaultValue: 1,
      },
      cover_image: { type: Sequelize.STRING(255), allowNull: true },
      source: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "md_upload",
      },
      source_path: { type: Sequelize.STRING(500), allowNull: true },
      volume_count: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      chapter_count: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      word_count: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      view_count: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      like_count: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      favorite_count: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: Sequelize.TINYINT,
        allowNull: false,
        defaultValue: 1,
        comment: "0-草稿, 1-公开, 2-回收站",
      },
      published_at: { type: Sequelize.DATE, allowNull: true },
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

    await queryInterface.addIndex("books", ["slug"], {
      name: "uk_books_slug",
      unique: true,
    });
    await queryInterface.addIndex("books", ["status", "published_at"], {
      name: "idx_books_status_published",
    });
    await queryInterface.addIndex("books", ["status", "like_count"], {
      name: "idx_books_status_like",
    });
    await queryInterface.addIndex("books", ["status", "favorite_count"], {
      name: "idx_books_status_fav",
    });
    await queryInterface.addIndex("books", ["status", "view_count"], {
      name: "idx_books_status_view",
    });
    await queryInterface.addIndex("books", ["owner_id"], {
      name: "idx_books_owner",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("books");
  },
};

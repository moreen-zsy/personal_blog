import { Op, type WhereOptions } from "sequelize";
import db from "../models/index.cjs";

const { Comment, User, Article } = db;

export interface CommentQuery {
  articleId?: number | bigint;
  userId?: number | bigint;
  status?: number;
  parentId?: number | bigint | null;
}

export const commentDao = {
  findById: (id: number | bigint) =>
    Comment.findByPk(id, {
      include: [
        { model: User, as: "user", attributes: ["id", "username", "nickname", "avatar"] },
        { model: Article, as: "article", attributes: ["id", "title", "slug"] },
        { model: Comment, as: "replies", include: [{ model: User, as: "user", attributes: ["id", "username", "nickname", "avatar"] }] },
      ],
    }),

  findAll: (query: CommentQuery = {}, page = 1, pageSize = 20) => {
    const where: WhereOptions = {};

    if (query.articleId) where.articleId = query.articleId;
    if (query.userId) where.userId = query.userId;
    if (query.status !== undefined) where.status = query.status;
    if (query.parentId !== undefined) where.parentId = query.parentId;

    return Comment.findAndCountAll({
      where,
      include: [
        { model: User, as: "user", attributes: ["id", "username", "nickname", "avatar"] },
        { model: Article, as: "article", attributes: ["id", "title", "slug"] },
      ],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      order: [["createdAt", "DESC"]],
    });
  },

  findByArticle: (articleId: number | bigint, status = 1, page = 1, pageSize = 20) =>
    Comment.findAndCountAll({
      where: { articleId, status, parentId: null },
      include: [
        { model: User, as: "user", attributes: ["id", "username", "nickname", "avatar"] },
        {
          model: Comment,
          as: "replies",
          where: { status },
          required: false,
          include: [{ model: User, as: "user", attributes: ["id", "username", "nickname", "avatar"] }],
        },
      ],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      order: [["createdAt", "DESC"]],
    }),

  findPending: (page = 1, pageSize = 20) =>
    Comment.findAndCountAll({
      where: { status: 0 },
      include: [
        { model: User, as: "user", attributes: ["id", "username", "nickname", "avatar"] },
        { model: Article, as: "article", attributes: ["id", "title", "slug"] },
      ],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      order: [["createdAt", "DESC"]],
    }),

  create: (data: any) => Comment.create(data),

  update: (id: number | bigint, data: any) =>
    Comment.update(data, { where: { id } }),

  updateStatus: (id: number | bigint, status: number) =>
    Comment.update({ status }, { where: { id } }),

  deleteById: (id: number | bigint) =>
    Comment.destroy({ where: { id } }),

  deleteByArticle: (articleId: number | bigint) =>
    Comment.destroy({ where: { articleId } }),

  countByStatus: () =>
    Comment.findAll({
      attributes: ["status", [db.sequelize.fn("COUNT", "*"), "count"]],
      group: ["status"],
      raw: true,
    }),
};

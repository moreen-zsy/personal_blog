import createHttpError from "http-errors";
import { Op } from "sequelize";
import db from "../models/index.cjs";
import { interactionDao } from "../dao/interaction.dao.js";
import {
  INTERACTION_ACTION,
  INTERACTION_TARGET,
  type InteractionAction,
  type InteractionTarget,
} from "../config/constants.js";
import { getClient } from "../config/redis_config.js";
import logger from "../utils/logger.js";

const { Article, Book, sequelize } = db;

const FIELDS: Record<InteractionTarget, Record<InteractionAction, string>> = {
  article: { like: "likeCount", favorite: "favoriteCount" },
  book: { like: "likeCount", favorite: "favoriteCount" },
};

const getTargetModel = (targetType: InteractionTarget) => {
  if (targetType === INTERACTION_TARGET.ARTICLE) return Article;
  if (targetType === INTERACTION_TARGET.BOOK) return Book;
  throw createHttpError(400, "不支持的互动对象", { code: "INVALID_TARGET" });
};

const isDuplicateError = (err: any) =>
  err?.name === "SequelizeUniqueConstraintError" ||
  err?.parent?.code === "ER_DUP_ENTRY" ||
  err?.code === "ER_DUP_ENTRY";

const VIEW_DEDUPE_SECONDS = 30 * 60;

export const interactionService = {
  /** 点赞/收藏（幂等） */
  add: async (
    targetType: InteractionTarget,
    targetId: number | bigint,
    action: InteractionAction,
    userId: number | bigint
  ) => {
    const Model = getTargetModel(targetType);
    const target = await (Model as any).findByPk(targetId);
    if (!target) {
      throw createHttpError(404, "目标不存在", { code: "TARGET_NOT_FOUND" });
    }

    let changed = false;
    await sequelize.transaction(async (transaction: any) => {
      try {
        await interactionDao.create(
          { userId, targetType, targetId, actionType: action },
          transaction
        );
        changed = true;
        await (target as any).increment(FIELDS[targetType][action], {
          by: 1,
          transaction,
        });
      } catch (err) {
        // 唯一索引冲突 = 已经点过，保持幂等
        if (!isDuplicateError(err)) throw err;
      }
    });

    const latest = await (Model as any).findByPk(targetId, {
      attributes: [FIELDS[targetType][action]],
    });
    return {
      changed,
      count: Number(latest?.[FIELDS[targetType][action]] ?? 0),
    };
  },

  /** 取消点赞/收藏（幂等） */
  remove: async (
    targetType: InteractionTarget,
    targetId: number | bigint,
    action: InteractionAction,
    userId: number | bigint
  ) => {
    const Model = getTargetModel(targetType);
    const target = await (Model as any).findByPk(targetId);
    if (!target) {
      throw createHttpError(404, "目标不存在", { code: "TARGET_NOT_FOUND" });
    }

    let changed = false;
    await sequelize.transaction(async (transaction: any) => {
      const affected = await interactionDao.destroy(
        userId,
        targetType,
        targetId,
        action,
        transaction
      );
      if (affected > 0) {
        changed = true;
        const field = FIELDS[targetType][action];
        await (Model as any).decrement(field, {
          by: 1,
          where: { id: targetId, [field]: { [Op.gt]: 0 } },
          transaction,
        });
      }
    });

    const latest = await (Model as any).findByPk(targetId, {
      attributes: [FIELDS[targetType][action]],
    });
    return {
      changed,
      count: Math.max(0, Number(latest?.[FIELDS[targetType][action]] ?? 0)),
    };
  },

  getStates: (
    userId: number | bigint,
    targetType: InteractionTarget,
    ids: (number | bigint)[]
  ) => interactionDao.findStates(userId, targetType, ids),

  /** 浏览量 +1；同一访客 30 分钟内只计一次 */
  recordView: async (
    targetType: InteractionTarget,
    targetId: number | bigint,
    visitor: string
  ) => {
    const key = `view:${targetType}:${targetId}:${visitor}`;
    try {
      const client = await getClient();
      const ok = await client.set(key, "1", { NX: true, EX: VIEW_DEDUPE_SECONDS });
      if (ok !== "OK") return { counted: false };
    } catch (err) {
      // Redis 不可用时不影响计数，退化为每次都记
      logger.warn("浏览去重失败，降级为直接计数:", err);
    }

    const Model = getTargetModel(targetType);
    await (Model as any).increment("viewCount", { where: { id: targetId } });
    return { counted: true };
  },
};

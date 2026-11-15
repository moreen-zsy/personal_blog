import db from "../models/index.cjs";
import type { InteractionAction, InteractionTarget } from "../config/constants.js";

const { UserInteraction } = db;

export interface InteractionState {
  liked: Set<string>;
  favorited: Set<string>;
}

export const interactionDao = {
  /** 批量查询当前用户对一组目标的互动状态 */
  findStates: async (
    userId: number | bigint,
    targetType: InteractionTarget,
    targetIds: (number | bigint)[],
    actions: InteractionAction[] = ["like", "favorite"]
  ): Promise<InteractionState> => {
    const result: InteractionState = {
      liked: new Set<string>(),
      favorited: new Set<string>(),
    };
    if (targetIds.length === 0) return result;

    const rows = await UserInteraction.findAll({
      where: {
        userId,
        targetType,
        actionType: actions as any,
        targetId: targetIds as any,
      },
      attributes: ["targetId", "actionType"],
      raw: true,
    });

    for (const row of rows as any[]) {
      const id = String(row.targetId);
      if (row.actionType === "like") result.liked.add(id);
      if (row.actionType === "favorite") result.favorited.add(id);
    }
    return result;
  },

  /** 某用户收藏/点赞过的目标 id 列表 */
  findTargetIds: async (
    userId: number | bigint,
    targetType: InteractionTarget,
    actionType: InteractionAction
  ) => {
    const rows = await UserInteraction.findAll({
      where: { userId, targetType, actionType } as any,
      attributes: ["targetId"],
      raw: true,
    });
    return (rows as any[]).map((row) => row.targetId as bigint);
  },

  create: (
    data: {
      userId: number | bigint;
      targetType: InteractionTarget;
      targetId: number | bigint;
      actionType: InteractionAction;
    },
    transaction?: any
  ) => UserInteraction.create(data as any, { transaction }),

  destroy: (
    userId: number | bigint,
    targetType: InteractionTarget,
    targetId: number | bigint,
    actionType: InteractionAction,
    transaction?: any
  ) =>
    UserInteraction.destroy({
      where: { userId, targetType, targetId, actionType } as any,
      transaction,
    }),

  removeByTarget: (targetType: InteractionTarget, targetId: number | bigint) =>
    UserInteraction.destroy({ where: { targetType, targetId } as any }),
};

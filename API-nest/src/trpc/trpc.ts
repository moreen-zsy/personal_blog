/**
 * tRPC 初始化与公共过程（procedure）
 *
 * 三层过程：
 *  - publicProcedure     公开接口
 *  - protectedProcedure  需要登录（Bearer Token）
 *  - adminProcedure      需要管理员角色
 *
 * 所有过程都挂载 errorMapper 中间件，把业务层抛出的 http-errors
 * 转换为对应的 tRPC 错误码，保持与旧 REST 接口一致的 HTTP 语义。
 */
import { initTRPC, TRPCError } from "@trpc/server";
import createHttpError from "http-errors";
import { ROLE } from "../config/constants.js";
import { getClient } from "../config/redis_config.js";
import type { Context } from "./context.js";

const t = initTRPC.context<Context>().create({
  errorFormatter({ shape, error }) {
    const cause = error.cause as { code?: string; issues?: unknown[] } | undefined;

    // 输入校验失败：zod 的 issues 放在 cause 上，这里透出字段级错误
    const issues = error.code === "BAD_REQUEST" ? cause?.issues : undefined;

    return {
      ...shape,
      message: issues ? "参数校验失败" : shape.message,
      data: {
        ...shape.data,
        // 业务层自定义的 errorCode（services 中 createHttpError 的 code）
        errorCode: cause?.code,
        issues,
      },
    };
  },
});

/** http-errors 状态码 -> tRPC 错误码 */
const HTTP_TO_TRPC = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  422: "UNPROCESSABLE_CONTENT",
  429: "TOO_MANY_REQUESTS",
} as const;

/**
 * 业务错误映射中间件
 * services 层统一使用 http-errors 抛错，这里转换成 TRPCError，
 * 让客户端拿到正确的错误码与原始中文提示。
 */
const errorMapper = t.middleware(async ({ next }) => {
  const result = await next();
  if (result.ok) return result;

  const cause = result.error.cause;
  if (createHttpError.isHttpError(cause)) {
    const status = cause.status;
    throw new TRPCError({
      code: HTTP_TO_TRPC[status as keyof typeof HTTP_TO_TRPC] ?? "INTERNAL_SERVER_ERROR",
      message: cause.message,
      cause,
    });
  }

  // zod 输入校验失败：统一成友好提示，字段级错误放在 cause.issues
  const issues = (cause as { issues?: unknown[] } | undefined)?.issues;
  if (result.error.code === "BAD_REQUEST" && Array.isArray(issues)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "参数校验失败",
      cause,
    });
  }

  // 已经是 tRPC 自身产生的错误，原样抛回
  throw result.error;
});

/** 登录校验 */
const isAuthed = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: ctx.authError === "invalid" ? "登录已过期" : "请先登录",
    });
  }
  return next({ ctx: { ...ctx, user: ctx.user } });
});

/** 管理员校验（必须在 isAuthed 之后使用） */
const isAdmin = t.middleware(({ ctx, next }) => {
  if (!ctx.user || ctx.user.role !== ROLE.ADMIN) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "需要管理员权限",
    });
  }
  return next();
});

/**
 * 查询结果缓存中间件（仅对 query 生效）
 *
 * 缓存键：trpc:<过程路径>:<稳定序列化后的原始入参>
 * Redis 不可用时自动降级为直接执行，不影响接口可用性。
 * 写操作通过 invalidateTRPCCache() 主动失效。
 */
export function cached(ttl = 60) {
  return t.middleware(async ({ path, type, getRawInput, next }) => {
    if (type !== "query") return next();

    const input = await getRawInput();
    const cacheKey = `trpc:${path}:${JSON.stringify(input ?? null)}`;

    let client: Awaited<ReturnType<typeof getClient>>;
    try {
      client = await getClient();
    } catch {
      return next();
    }

    try {
      const hit = await client.get(cacheKey);
      if (hit) {
        return { ok: true, data: JSON.parse(hit) } as any;
      }
    } catch {
      // 读取缓存失败时忽略缓存，继续查库
    }

    const result = await next();
    if (result.ok) {
      try {
        // 异步写缓存，不阻塞响应
        client.setEx(cacheKey, ttl, JSON.stringify(result.data)).catch(() => {});
      } catch {
        // 序列化失败（如 BigInt）时跳过缓存，不影响本次响应
      }
    }
    return result;
  });
}

export const publicProcedure = t.procedure.use(errorMapper);
export const protectedProcedure = publicProcedure.use(isAuthed);
export const adminProcedure = protectedProcedure.use(isAdmin);

export const router = t.router;

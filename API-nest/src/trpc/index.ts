/**
 * tRPC 对外出口
 *
 * 前端（UI / FlatUI）可直接：
 *   import type { AppRouter } from "@blog/api/src/trpc/index.js";
 * 或按自身路径别名导入，获得完整的输入/输出类型推导。
 */
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "./routers/index.js";

export { appRouter } from "./routers/index.js";
export type { AppRouter } from "./routers/index.js";
export { createContext } from "./context.js";
export type { Context, AuthUser, AuthError } from "./context.js";

/** 所有过程的入参类型：RouterInputs["article"]["create"] */
export type RouterInputs = inferRouterInputs<AppRouter>;
/** 所有过程的返回值类型：RouterOutputs["article"]["published"] */
export type RouterOutputs = inferRouterOutputs<AppRouter>;

/**
 * 应用总路由：按业务域拆分子路由
 *
 * 客户端可通过 AppRouter 类型获得完整的端到端类型推导。
 */
import { router } from "../trpc.js";
import { authRouter } from "./auth.router.js";
import { articleRouter } from "./article.router.js";
import { categoryRouter } from "./category.router.js";
import { tagRouter } from "./tag.router.js";
import { commentRouter } from "./comment.router.js";
import { linkRouter } from "./link.router.js";
import { mailRouter } from "./mail.router.js";
import { searchRouter } from "./search.router.js";
import { siteConfigRouter } from "./siteConfig.router.js";
import { uploadRouter } from "./upload.router.js";
import { userRouter } from "./user.router.js";
import { healthRouter } from "./health.router.js";

export const appRouter = router({
    auth: authRouter,
    article: articleRouter,
    category: categoryRouter,
    tag: tagRouter,
    comment: commentRouter,
    link: linkRouter,
    mail: mailRouter,
    search: searchRouter,
    siteConfig: siteConfigRouter,
    upload: uploadRouter,
    user: userRouter,
    health: healthRouter,
});

/** 供前端 `import type { AppRouter }` 使用 */
export type AppRouter = typeof appRouter;

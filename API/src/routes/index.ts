import { Router } from "express";
import authRoutes from "./auth.js";
import articleRoutes from "./article.js";
import bookRoutes from "./book.js";
import bookCategoryRoutes from "./bookCategory.js";
import categoryRoutes from "./category.js";
import tagRoutes from "./tag.js";
import commentRoutes from "./comment.js";
import linkRoutes from "./link.js";
import mailRoutes from "./mail.js";
import searchRoutes from "./search.js";
import uploadRoutes from "./upload.js";
import siteConfigRoutes from "./siteConfig.js";
import userRoutes from "./user.js";
import { isReady } from "../utils/isReady.js";
import { getClient } from "../config/redis_config.js";
const router = Router();

// 健康检查
router.get("/health", async (_req, res) => {
    const client = await getClient();
    const health = await client.hGetAll("health");
    /**
     * @object health {
     *  isMysql: boolean,
     *  isRedis: boolean,
     *  is...
     * }
     */
    if (Object.keys(health).length > 0) {
        // Redis hGetAll 返回的是字符串，需将 "1"/"0" 转换为 boolean， 可以使用toBoolean(), 0是假值。
        res.json({
            code: 0,
            message: "ok",
            data: {
                isMysql: health.isMysql === "1" ? true : false,
                isRedis: health.isRedis === "1" ? true : false,
            },
        });
        return;
    }
    // 查询项目设施状态
    const { isRedis, isMysql } = await isReady();
    res.json({
        code: 0,
        message: "ok",
        data: {
            isRedis: isRedis === 1 ? true : false,
            isMysql: isMysql === 1 ? true : false,
        },
    });
});

// API 路由挂载
router.use("/auth", authRoutes);
router.use("/articles", articleRoutes);
router.use("/books", bookRoutes);
router.use("/book-categories", bookCategoryRoutes);
router.use("/categories", categoryRoutes);
router.use("/tags", tagRoutes);
router.use("/comments", commentRoutes);
router.use("/links", linkRoutes);
router.use("/mails", mailRoutes);
router.use("/search", searchRoutes);
router.use("/uploads", uploadRoutes);
router.use("/configs", siteConfigRoutes);
router.use("/users", userRoutes);

export default router;

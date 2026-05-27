import { Router } from "express";
import authRoutes from "./auth.js";
import articleRoutes from "./article.js";
import categoryRoutes from "./category.js";
import tagRoutes from "./tag.js";
import commentRoutes from "./comment.js";
import linkRoutes from "./link.js";
import uploadRoutes from "./upload.js";
import siteConfigRoutes from "./siteConfig.js";
import userRoutes from "./user.js";

const router = Router();

// 健康检查
router.get("/health", (_req, res) => {
  res.json({ code: 0, message: "ok", data: { timestamp: new Date().toISOString() } });
});

// API 路由挂载
router.use("/auth", authRoutes);
router.use("/articles", articleRoutes);
router.use("/categories", categoryRoutes);
router.use("/tags", tagRoutes);
router.use("/comments", commentRoutes);
router.use("/links", linkRoutes);
router.use("/uploads", uploadRoutes);
router.use("/configs", siteConfigRoutes);
router.use("/users", userRoutes);

export default router;

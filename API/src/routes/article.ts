import { Router } from "express";
import { articleController } from "../controller/article.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.js";

const router = Router();

// 公开接口
router.get("/published", articleController.publishedList);
router.get("/archive", articleController.archive);
router.get("/stats", articleController.stats);
router.get("/slug/:slug", articleController.detailBySlug);
router.get("/:id", articleController.detail);

// 需认证接口
router.get("/", authenticate, articleController.list);
router.post("/", authenticate, articleController.create);
router.put("/:id", authenticate, articleController.update);
router.delete("/:id", authenticate, articleController.remove);
router.post("/:id/restore", authenticate, articleController.restore);
router.delete("/:id/force", authenticate, requireAdmin, articleController.forceDelete);
router.post("/:id/like", articleController.like);

export default router;

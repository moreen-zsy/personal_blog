import { Router } from "express";
import { commentController } from "../controller/comment.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.js";

const router = Router();

// 公开接口
router.get("/article/:articleId", commentController.byArticle);

// 需认证接口
router.get("/", authenticate, commentController.list);
router.get("/pending", authenticate, requireAdmin, commentController.pending);
router.post("/", commentController.create);
router.post("/:id/reply", commentController.reply);
router.put("/:id", authenticate, commentController.update);
router.put(
  "/:id/approve",
  authenticate,
  requireAdmin,
  commentController.approve
);
router.put("/:id/reject", authenticate, requireAdmin, commentController.reject);
router.delete("/:id", authenticate, commentController.remove);
router.get("/stats", authenticate, requireAdmin, commentController.stats);

export default router;

import { Router } from "express";
import { tagController } from "../controller/tag.controller.js";
import { authenticate } from "../middlewares/auth.js";

const router = Router();

// 公开接口
router.get("/cloud", tagController.cloud);
router.get("/slug/:slug", tagController.detailBySlug);
router.get("/:id", tagController.detail);

// 需认证接口
router.get("/", authenticate, tagController.list);
router.post("/", authenticate, tagController.create);
router.put("/:id", authenticate, tagController.update);
router.delete("/:id", authenticate, tagController.remove);

export default router;

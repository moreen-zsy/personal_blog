import { Router } from "express";
import { categoryController } from "../controller/category.controller.js";
import { authenticate } from "../middlewares/auth.js";

const router = Router();

// 公开接口
router.get("/tree", categoryController.tree);
router.get("/with-count", categoryController.withArticleCount);
router.get("/slug/:slug", categoryController.detailBySlug);
router.get("/:id", categoryController.detail);

// 需认证接口
router.get("/", authenticate, categoryController.list);
router.post("/", authenticate, categoryController.create);
router.put("/:id", authenticate, categoryController.update);
router.delete("/:id", authenticate, categoryController.remove);

export default router;

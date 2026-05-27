import { Router } from "express";
import { siteConfigController } from "../controller/siteConfig.controller.js";
import { authenticate } from "../middlewares/auth.js";

const router = Router();

// 公开接口
router.get("/site-info", siteConfigController.siteInfo);
router.get("/page-size", siteConfigController.pageSize);

// 需认证接口
router.get("/", authenticate, siteConfigController.all);
router.get("/:key", authenticate, siteConfigController.byKey);
router.put("/:key", authenticate, siteConfigController.update);
router.put("/:key/upsert", authenticate, siteConfigController.upsert);
router.post("/batch", authenticate, siteConfigController.batchUpdate);

export default router;

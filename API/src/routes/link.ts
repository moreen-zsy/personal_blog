import { Router } from "express";
import { linkController } from "../controller/link.controller.js";
import { authenticate } from "../middlewares/auth.js";

const router = Router();

// 公开接口
router.get("/enabled", linkController.enabled);

// 需认证接口
router.get("/", authenticate, linkController.list);
router.get("/:id", authenticate, linkController.detail);
router.post("/", authenticate, linkController.create);
router.put("/:id", authenticate, linkController.update);
router.put("/:id/status", authenticate, linkController.updateStatus);
router.delete("/:id", authenticate, linkController.remove);

export default router;

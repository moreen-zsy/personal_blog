import { Router } from "express";
import { userController } from "../controller/user.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.js";

const router = Router();

// 管理员接口
router.get("/", authenticate, requireAdmin, userController.list);
router.post("/", authenticate, requireAdmin, userController.create);
router.put("/:id/status", authenticate, requireAdmin, userController.updateStatus);
router.put("/:id/role", authenticate, requireAdmin, userController.updateRole);
router.delete("/:id", authenticate, requireAdmin, userController.remove);

// 通用接口（用户可查看/修改自己）
router.get("/:id", authenticate, userController.detail);
router.put("/:id", authenticate, userController.update);

export default router;

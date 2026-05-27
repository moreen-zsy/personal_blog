import { Router } from "express";
import { authController } from "../controller/auth.controller.js";
import { authenticate } from "../middlewares/auth.js";

const router = Router();

router.post("/login", authController.login);
router.post("/register", authController.register);
router.get("/me", authenticate, authController.me);
router.put("/change-password", authenticate, authController.changePassword);

export default router;

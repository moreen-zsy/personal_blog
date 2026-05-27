import { Router } from "express";
import { uploadController } from "../controller/upload.controller.js";
import { authenticate } from "../middlewares/auth.js";

const router = Router();

router.get("/", authenticate, uploadController.list);
router.get("/:id", authenticate, uploadController.detail);
router.post("/", authenticate, uploadController.create);
router.delete("/:id", authenticate, uploadController.remove);
router.post("/batch-delete", authenticate, uploadController.removeBatch);

export default router;

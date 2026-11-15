import { Router } from "express";
import { tagController } from "../controller/tag.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
    tagIdParamSchema,
    tagSlugParamSchema,
    createTagSchema,
    updateTagSchema,
} from "@blog/shared/schema/tag";

const router = Router();

// 公开接口
router.get("/cloud", tagController.cloud);
router.get(
    "/slug/:slug",
    validate({ params: tagSlugParamSchema }),
    tagController.detailBySlug
);
router.get(
    "/:id",
    validate({ params: tagIdParamSchema }),
    tagController.detail
);

// 需认证接口
router.get("/", authenticate, tagController.list);
router.post(
    "/",
    authenticate,
    requireAdmin,
    validate({ body: createTagSchema }),
    tagController.create
);
router.put(
    "/:id",
    authenticate,
    requireAdmin,
    validate({ params: tagIdParamSchema, body: updateTagSchema }),
    tagController.update
);
router.delete(
    "/:id",
    authenticate,
    requireAdmin,
    validate({ params: tagIdParamSchema }),
    tagController.remove
);

export default router;

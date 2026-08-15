import { Router } from "express";
import { tagController } from "../controller/tag.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
    tagIdParamSchema,
    tagSlugParamSchema,
    createTagSchema,
    updateTagSchema,
} from "../router-schema/tag.schema.js";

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
    validate({ body: createTagSchema }),
    tagController.create
);
router.put(
    "/:id",
    authenticate,
    validate({ params: tagIdParamSchema, body: updateTagSchema }),
    tagController.update
);
router.delete(
    "/:id",
    authenticate,
    validate({ params: tagIdParamSchema }),
    tagController.remove
);

export default router;

import { Router } from "express";
import { categoryController } from "../controller/category.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
    categoryIdParamSchema,
    categorySlugParamSchema,
    createCategorySchema,
    updateCategorySchema,
} from "@blog/shared/schema/category";

const router = Router();

// 公开接口
router.get("/tree", categoryController.tree);
router.get("/with-count", categoryController.withArticleCount);
router.get(
    "/slug/:slug",
    validate({ params: categorySlugParamSchema }),
    categoryController.detailBySlug
);
router.get(
    "/:id",
    validate({ params: categoryIdParamSchema }),
    categoryController.detail
);

// 需认证接口
router.get("/", authenticate, categoryController.list);
router.post(
    "/",
    authenticate,
    requireAdmin,
    validate({ body: createCategorySchema }),
    categoryController.create
);
router.put(
    "/:id",
    authenticate,
    requireAdmin,
    validate({ params: categoryIdParamSchema, body: updateCategorySchema }),
    categoryController.update
);
router.delete(
    "/:id",
    authenticate,
    requireAdmin,
    validate({ params: categoryIdParamSchema }),
    categoryController.remove
);

export default router;

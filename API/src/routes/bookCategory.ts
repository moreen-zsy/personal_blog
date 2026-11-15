import { Router } from "express";
import { bookCategoryController } from "../controller/bookCategory.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  bookCategoryIdParamSchema,
  createBookCategorySchema,
  updateBookCategorySchema,
} from "@blog/shared/schema/bookCategory";

const router = Router();

// 公开：分类列表（含公开书籍数）
router.get("/", bookCategoryController.list);

// 管理员：分类维护
router.post(
  "/",
  authenticate,
  requireAdmin,
  validate({ body: createBookCategorySchema }),
  bookCategoryController.create
);
router.put(
  "/:id",
  authenticate,
  requireAdmin,
  validate({
    params: bookCategoryIdParamSchema,
    body: updateBookCategorySchema,
  }),
  bookCategoryController.update
);
router.delete(
  "/:id",
  authenticate,
  requireAdmin,
  validate({ params: bookCategoryIdParamSchema }),
  bookCategoryController.remove
);

export default router;

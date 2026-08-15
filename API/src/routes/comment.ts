import { Router } from "express";
import { commentController } from "../controller/comment.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
    commentIdParamSchema,
    commentByArticleParamSchema,
    commentPaginationQuerySchema,
    createCommentSchema,
    replyCommentSchema,
    updateCommentSchema,
} from "../router-schema/comment.schema.js";

const router = Router();

// 公开接口
router.get(
    "/article/:articleId",
    validate({
        params: commentByArticleParamSchema,
        query: commentPaginationQuerySchema,
    }),
    commentController.byArticle
);

// 需认证接口
router.get("/", authenticate, commentController.list);
router.get("/pending", authenticate, requireAdmin, commentController.pending);
router.post(
    "/",
    validate({ body: createCommentSchema }),
    commentController.create
);
router.post(
    "/:id/reply",
    validate({ params: commentIdParamSchema, body: replyCommentSchema }),
    commentController.reply
);
router.put(
    "/:id",
    authenticate,
    validate({ params: commentIdParamSchema, body: updateCommentSchema }),
    commentController.update
);
router.put(
    "/:id/approve",
    authenticate,
    requireAdmin,
    validate({ params: commentIdParamSchema }),
    commentController.approve
);
router.put(
    "/:id/reject",
    authenticate,
    requireAdmin,
    validate({ params: commentIdParamSchema }),
    commentController.reject
);
router.delete(
    "/:id",
    authenticate,
    validate({ params: commentIdParamSchema }),
    commentController.remove
);
router.get("/stats", authenticate, requireAdmin, commentController.stats);

export default router;

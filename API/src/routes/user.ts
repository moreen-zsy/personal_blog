import { Router } from "express";
import { userController } from "../controller/user.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
    userIdParamSchema,
    userListQuerySchema,
    createUserSchema,
    updateUserSchema,
    updateUserStatusSchema,
    updateUserRoleSchema,
} from "../router-schema/user.schema.js";

const router = Router();

// 管理员接口
router.get(
    "/",
    authenticate,
    requireAdmin,
    validate({ query: userListQuerySchema }),
    userController.list
);
router.post(
    "/",
    authenticate,
    requireAdmin,
    validate({ body: createUserSchema }),
    userController.create
);
router.put(
    "/:id/status",
    authenticate,
    requireAdmin,
    validate({ params: userIdParamSchema, body: updateUserStatusSchema }),
    userController.updateStatus
);
router.put(
    "/:id/role",
    authenticate,
    requireAdmin,
    validate({ params: userIdParamSchema, body: updateUserRoleSchema }),
    userController.updateRole
);
router.delete(
    "/:id",
    authenticate,
    requireAdmin,
    validate({ params: userIdParamSchema }),
    userController.remove
);

// 通用接口（用户可查看/修改自己）
router.get(
    "/:id",
    authenticate,
    validate({ params: userIdParamSchema }),
    userController.detail
);
router.put(
    "/:id",
    authenticate,
    validate({ params: userIdParamSchema, body: updateUserSchema }),
    userController.update
);

export default router;

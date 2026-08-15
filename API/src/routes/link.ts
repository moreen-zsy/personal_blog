import { Router } from "express";
import { linkController } from "../controller/link.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
    linkIdParamSchema,
    createLinkSchema,
    updateLinkSchema,
    updateLinkStatusSchema,
} from "../router-schema/link.schema.js";

const router = Router();

// 公开接口
router.get("/enabled", linkController.enabled);

// 需认证接口
router.get("/", authenticate, linkController.list);
router.get(
    "/:id",
    authenticate,
    validate({ params: linkIdParamSchema }),
    linkController.detail
);
router.post(
    "/",
    authenticate,
    validate({ body: createLinkSchema }),
    linkController.create
);
router.put(
    "/:id",
    authenticate,
    validate({ params: linkIdParamSchema, body: updateLinkSchema }),
    linkController.update
);
router.put(
    "/:id/status",
    authenticate,
    validate({ params: linkIdParamSchema, body: updateLinkStatusSchema }),
    linkController.updateStatus
);
router.delete(
    "/:id",
    authenticate,
    validate({ params: linkIdParamSchema }),
    linkController.remove
);

export default router;

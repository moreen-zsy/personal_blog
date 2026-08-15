import { Router } from "express";
import { uploadController } from "../controller/upload.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
    uploadIdParamSchema,
    uploadQuerySchema,
    uploadBatchDeleteSchema,
} from "../router-schema/upload.schema.js";

const router = Router();

router.get(
    "/",
    authenticate,
    validate({ query: uploadQuerySchema }),
    uploadController.list
);
router.get(
    "/:id",
    authenticate,
    validate({ params: uploadIdParamSchema }),
    uploadController.detail
);
router.post("/", authenticate, uploadController.create);
router.post(
    "/batch-delete",
    authenticate,
    validate({ body: uploadBatchDeleteSchema }),
    uploadController.removeBatch
);
router.delete(
    "/:id",
    authenticate,
    validate({ params: uploadIdParamSchema }),
    uploadController.remove
);

export default router;

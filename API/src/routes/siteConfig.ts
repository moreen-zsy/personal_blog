import { Router } from "express";
import { siteConfigController } from "../controller/siteConfig.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
    configKeyParamSchema,
    updateConfigSchema,
    upsertConfigSchema,
    batchUpdateConfigSchema,
} from "../router-schema/siteConfig.schema.js";

const router = Router();

// 公开接口
router.get("/site-info", siteConfigController.siteInfo);
router.get("/page-size", siteConfigController.pageSize);

// 需认证接口
router.get("/", authenticate, siteConfigController.all);
router.get(
    "/:key",
    authenticate,
    validate({ params: configKeyParamSchema }),
    siteConfigController.byKey
);
router.put(
    "/:key",
    authenticate,
    validate({ params: configKeyParamSchema, body: updateConfigSchema }),
    siteConfigController.update
);
router.put(
    "/:key/upsert",
    authenticate,
    validate({ params: configKeyParamSchema, body: upsertConfigSchema }),
    siteConfigController.upsert
);
router.post(
    "/batch",
    authenticate,
    validate({ body: batchUpdateConfigSchema }),
    siteConfigController.batchUpdate
);

export default router;

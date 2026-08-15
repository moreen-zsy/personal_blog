import { Router } from "express";
import { mailController } from "../controller/mail.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { sendBatchMailSchema } from "../router-schema/mail.schema.js";

const router = Router();

// 批量发送邮件（仅管理员）
router.post(
  "/send",
  authenticate,
  requireAdmin,
  validate({ body: sendBatchMailSchema }),
  (req, res, next) => {
    // #swagger.tags = ['邮件']
    // #swagger.description = '批量发送邮件（管理员）'
    // #swagger.security = [{ "bearerAuth": [] }]
    // #swagger.parameters['body'] = {
    //   in: 'body',
    //   description: '批量邮件：收件人列表、主题、正文模板（支持 {变量} 占位符）',
    //   schema: { $ref: '#/definitions/SendBatchMailDto' }
    // }
    mailController.sendBatch(req, res, next);
  }
);

export default router;

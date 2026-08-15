import { Request, Response, NextFunction } from "express";
import { BaseController } from "./base.js";
import { mailService } from "../services/mail.service.js";

class MailController extends BaseController {
  /** 批量发送邮件（管理员） */
  sendBatch = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await mailService.sendBatch(req.body);
      this.ok(res, result, "批量发送完成");
    } catch (err) {
      next(err);
    }
  };
}

export const mailController = new MailController();

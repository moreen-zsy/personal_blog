import { Injectable } from "@nestjs/common";
import { mailService } from "../../services/mail.service.js";

/** 邮件服务（Nest 包装，逻辑见迁移自 API/ 的 services/mail.service.ts） */
@Injectable()
export class MailService {
    readonly sendBatch = mailService.sendBatch;
}

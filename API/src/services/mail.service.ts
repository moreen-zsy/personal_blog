/**
 * 批量邮件发送服务
 * 支持：指定收件人列表（可含个性化变量）、统一主题与正文模板。
 * 通过简单的 {var} 占位符实现个性化。
 */
import { sendMailBatch } from "../config/email.js";
import createHttpError from "http-errors";

export interface MailRecipient {
  to: string;
  data?: Record<string, unknown>;
}

export interface SendBatchMailDto {
  /** 收件人：字符串列表（无个性化）或 {to, data} 对象列表（含个性化变量） */
  recipients: string[] | MailRecipient[];
  subject: string;
  /** 正文模板，支持 {变量名} 占位符，如 "你好 {name}" */
  html: string;
  /** 当 recipients 为纯字符串列表时，此变量提供统一个性化数据前缀 */
  defaultData?: Record<string, unknown>;
}

/** 渲染模板：将 {key} 替换为 data 中的值 */
function renderTemplate(template: string, data: Record<string, unknown>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => {
    const value = data[key];
    return value === undefined || value === null ? match : String(value);
  });
}

export const mailService = {
  sendBatch: async (dto: SendBatchMailDto) => {
    if (!dto.recipients || dto.recipients.length === 0) {
      throw createHttpError(400, "收件人列表不能为空", {
        code: "MAIL_RECIPIENTS_REQUIRED",
      });
    }
    if (dto.recipients.length > 500) {
      throw createHttpError(400, "单次最多发送 500 封", {
        code: "MAIL_TOO_MANY",
      });
    }
    if (!dto.subject || !dto.html) {
      throw createHttpError(400, "主题和正文不能为空", {
        code: "MAIL_CONTENT_REQUIRED",
      });
    }

    // 规整为 {to, data} 列表
    const normalized: MailRecipient[] = dto.recipients.map((r) => {
      if (typeof r === "string") {
        return { to: r, data: dto.defaultData || {} };
      }
      return { to: r.to, data: { ...(dto.defaultData || {}), ...(r.data || {}) } };
    });

    // 发件前校验邮箱格式（简单校验）
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalid = normalized.filter((r) => !emailRe.test(r.to));
    if (invalid.length > 0) {
      throw createHttpError(
        400,
        `存在非法邮箱地址：${invalid.map((r) => r.to).join(", ")}`,
        { code: "MAIL_INVALID_EMAIL" }
      );
    }

    // 逐个发送（个性化渲染）
    const results = await sendMailBatch(
      normalized,
      dto.subject,
      (data) => renderTemplate(dto.html || "", data)
    );

    const succeeded = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.filter((r) => r.status === "rejected").length;

    return { total: normalized.length, succeeded, failed };
  },
};

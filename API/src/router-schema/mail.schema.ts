/**
 * 批量邮件发送相关路由的 zod 校验 schema
 */
import { z } from "zod";

/** 收件人对象（含个性化数据） */
const recipientObjectSchema = z.object({
  to: z.string().email("邮箱格式不正确"),
  data: z.record(z.string(), z.unknown()).optional(),
});

/** 批量发送邮件：body（管理员） */
export const sendBatchMailSchema = z.object({
  recipients: z
    .array(
      z.union([z.string().email("邮箱格式不正确"), recipientObjectSchema])
    )
    .min(1, "收件人列表不能为空")
    .max(500, "单次最多发送 500 封"),
  subject: z.string().min(1, "主题不能为空").max(200, "主题过长"),
  html: z.string().min(1, "正文不能为空"),
  defaultData: z.record(z.string(), z.unknown()).optional(),
});

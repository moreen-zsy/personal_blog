/**
 * ### 邮件接口 (Mail API)
 *
 * 对应后端路由: `/api/mails`
 *
 * | # | 方法 | 路径          | 认证     | 描述           |
 * |---|------|---------------|----------|----------------|
 * | 1 | POST | `/mails/send` | ✅ 管理  | 批量发送邮件   |
 *
 * > 当前仅支持管理员批量发送邮件，无公开接口。
 */
import { axiosInstance } from "../axios_instance";

// ======================== 类型定义 ========================

/** 收件人格式：纯邮箱字符串或带模板变量的对象 */
export type MailRecipient =
    | string
    | {
          to: string;
          data?: Record<string, unknown>;
      };

/** 批量发送邮件请求体 */
export interface SendBatchMailPayload {
    /** 收件人列表（1-500 个），支持纯邮箱或带变量的对象 */
    recipients: MailRecipient[];
    /** 邮件主题（1-200 字符） */
    subject: string;
    /** HTML 格式邮件正文 */
    html: string;
    /** 模板变量默认值，所有收件人共用 */
    defaultData?: Record<string, unknown>;
}

// ======================== 写入接口 ========================

/**
 * 批量发送邮件
 *
 * - 路径: `POST /api/mails/send`
 * - 认证: 需要认证 + 管理员权限
 *
 * **功能说明:**
 * - 支持 1-500 个收件人
 * - 收件人可以是纯邮箱字符串，也可以是带模板变量的对象
 * - 邮件正文为 HTML 格式，支持模板变量插值
 *
 * @param data - 邮件发送配置（收件人、主题、正文等）
 * @returns 发送结果
 */
export async function sendBatchMail(data: SendBatchMailPayload): Promise<any> {
    return axiosInstance.post("/api/mails/send", data);
}

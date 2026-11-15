/**
 * 邮件服务配置与发送封装（基于 nodemailer）
 *
 * 环境变量：
 *   SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS
 *   EMAIL_FROM  （发件人显示名，可选）
 *
 * 本项目默认使用 Outlook 邮箱（smtp.office365.com:587, TLS）。
 * 若未配置 SMTP_HOST，则默认走 Outlook 配置。
 */
import nodemailer from "nodemailer";
import logger from "../utils/logger.js";

/** Outlook 默认 SMTP 配置 */
const OUTLOOK_SMTP = {
    host: "smtp.office365.com",
    port: 587,
    secure: false, // Outlook 用 STARTTLS（587），secure 需为 false
};

const SMTP_HOST = process.env.SMTP_HOST || OUTLOOK_SMTP.host;
const SMTP_PORT = Number(process.env.SMTP_PORT) || OUTLOOK_SMTP.port;
const SMTP_SECURE = process.env.SMTP_SECURE === "true";

const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";

/** 发件人地址：默认用 SMTP 账号 */
export const EMAIL_FROM = process.env.EMAIL_FROM || SMTP_USER;

// 创建全局重用的 transport（连接复用，性能更好）
let transporter: nodemailer.Transporter | null = null;

/** 是否已配置发件账号 */
export function isEmailConfigured(): boolean {
    return Boolean(SMTP_USER && SMTP_PASS && SMTP_HOST);
}

/**
 * 获取（并惰性初始化）transporter 单例
 */
function getTransporter(): nodemailer.Transporter {
    if (transporter) return transporter;

    if (!isEmailConfigured()) {
        throw new Error(
            "邮件服务未配置：请在环境变量中设置 SMTP_HOST / SMTP_USER / SMTP_PASS"
        );
    }

    transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_SECURE,
        auth: {
            user: SMTP_USER,
            pass: SMTP_PASS,
        },
        // 某些 SMTP 需要显式开启 TLS
        tls: {
            rejectUnauthorized: false,
        },
    });

    return transporter;
}

/**
 * 发送单封邮件
 * @param to 收件人（可多个，逗号分隔或数组）
 * @param subject 主题
 * @param html 邮件正文（HTML）
 * @param options 其它选项（text / attachments 等）
 */
export async function sendMail(
    to: string | string[],
    subject: string,
    html: string,
    options: Partial<nodemailer.SendMailOptions> = {}
) {
    const recipients = Array.isArray(to) ? to.join(",") : to;
    try {
        const info = await getTransporter().sendMail({
            from: `"moreen" <${EMAIL_FROM}>`,
            to: recipients,
            subject,
            html,
            ...options,
        });
        logger.info(
            `[Email] 邮件已发送 -> ${recipients} (id: ${info.messageId})`
        );
        return info;
    } catch (err) {
        logger.error("[Email] 邮件发送失败 ->", recipients, err);
        throw err;
    }
}

/**
 * 批量发送邮件：向多个收件人发送（可逐个个性化）
 * @param recipients 收件人列表（可含个性化 data）
 * @param subject 主题（字符串，或基于 data 生成主题的函数）
 * @param htmlBuilder 基于 data 生成 HTML 正文的函数
 */
export async function sendMailBatch(
    recipients: Array<{
        to: string;
        data?: Record<string, unknown>;
    }>,
    subject: string | ((data: Record<string, unknown>) => string),
    htmlBuilder: (data: Record<string, unknown>) => string
) {
    const tasks = recipients.map(async (r) => {
        const resolvedSubject =
            typeof subject === "function" ? subject(r.data || {}) : subject;
        const html = htmlBuilder(r.data || {});
        return sendMail(r.to, resolvedSubject, html);
    });
    return Promise.allSettled(tasks);
}

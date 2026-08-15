/**
 * 邮箱验证码服务
 * - 生成并发送验证码（存 Redis，TTL 5 分钟）
 * - 发送频率限制（同邮箱同类型 60 秒内只允许一次）
 * - 验证验证码（比对 + 删除，一次性）
 */
import { getClient } from "../config/redis_config.js";
import { sendMail } from "../config/email.js";
import createHttpError from "http-errors";
import logger from "../utils/logger.js";

/** 验证码用途类型 */
export type CodeType = "register" | "reset_password" | "login";

/** 验证码有效期（秒） */
const CODE_TTL = 5 * 60;
/** 发送频率限制间隔（秒） */
const SEND_LIMIT = 60;
/** 验证码长度 */
const CODE_LENGTH = 6;
/** 每日每个邮箱最大发送次数 */
const DAILY_LIMIT = 20;

/** redis key 前缀模板 */
const key = (email: string, type: CodeType) =>
    `email:code:${type}:${email.toLowerCase()}`;

/** 频率限制 key */
const limitKey = (email: string, type: CodeType) =>
    `email:code:limit:${type}:${email.toLowerCase()}`;

/** 每日计数 key */
const dailyKey = (email: string) => `email:code:daily:${email.toLowerCase()}`;

/** 生成随机数字验证码 */
function generateCode(): string {
    let code = "";
    for (let i = 0; i < CODE_LENGTH; i++) {
        code += Math.floor(Math.random() * 10).toString();
    }
    return code;
}

/**
 * 发送验证码
 * @param email 目标邮箱
 * @param type 验证码用途
 * @throws 409 发送过于频繁 / 超过每日限制
 */
export async function sendVerificationCode(
    email: string,
    type: CodeType = "register"
): Promise<void> {
    const client = await getClient();
    const lower = email.toLowerCase();

    // 频率限制：60 秒内同邮箱同类型只能发一次
    const limited = await client.set(limitKey(email, type), "1", {
        EX: SEND_LIMIT,
        NX: true,
    });
    if (!limited) {
        throw createHttpError(429, `发送过于频繁，请 ${SEND_LIMIT} 秒后再试`, {
            code: "EMAIL_CODE_TOO_FREQUENT",
        });
    }

    // 每日限制
    const daily = await client.incr(dailyKey(lower));
    if (daily === 1) {
        // 当天首次，设置 24 小时过期
        await client.expire(dailyKey(lower), 24 * 3600);
    }
    if (daily > DAILY_LIMIT) {
        throw createHttpError(429, `该邮箱今日发送次数已达上限`, {
            code: "EMAIL_DAILY_LIMIT",
        });
    }

    // 生成并缓存验证码
    const code = generateCode();
    await client.setEx(key(email, type), CODE_TTL, code);

    // 发送邮件
    const subject =
        type === "reset_password"
            ? "【个人博客】重置密码验证码"
            : type === "login"
              ? "【个人博客】登录验证码"
              : "【个人博客】注册验证码";

    const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:20px;border:1px solid #eee;border-radius:8px">
      <h2 style="color:#333">个人博客</h2>
      <p>您好！您的验证码为：</p>
      <p style="font-size:32px;font-weight:bold;color:#2f6fed;letter-spacing:4px">${code}</p>
      <p style="color:#888">验证码 ${Math.floor(CODE_TTL / 60)} 分钟内有效，请勿泄露给他人。</p>
    </div>`;

    try {
        await sendMail(email, subject, html);
        logger.info(`[验证码] 已发送 -> ${email} (type: ${type})`);
    } catch (err) {
        // 发送失败则删除已写入的验证码与限制，允许重试
        await client.del(key(email, type));
        await client.del(limitKey(email, type));
        throw createHttpError(500, "验证码发送失败，请稍后重试", {
            code: "EMAIL_SEND_FAILED",
        });
    }
}

/**
 * 验证验证码是否正确（校验后无论成败都删除，保证一次性）
 * @param email 邮箱
 * @param type 用途
 * @param code 用户输入的验证码
 * @returns boolean
 */
export async function verifyCode(
    email: string,
    type: CodeType,
    code: string
): Promise<boolean> {
    const client = await getClient();
    const stored = await client.get(key(email, type));
    if (!stored) {
        return false; // 验证码不存在或已过期
    }
    // 校验后立即删除（一次性）
    await client.del(key(email, type));
    return stored === code;
}

/**
 * 验证验证码，无效时抛出业务错误
 * @throws 400 验证码错误或已过期
 */
export async function assertCodeValid(
    email: string,
    type: CodeType,
    code: string
): Promise<void> {
    const valid = await verifyCode(email, type, code);
    if (!valid) {
        throw createHttpError(400, "验证码错误或已过期", {
            code: "EMAIL_CODE_INVALID",
        });
    }
}

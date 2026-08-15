/**
 * 认证相关路由的 zod 校验 schema
 */
import { z } from "zod";

/** 登录：body */
export const loginSchema = z.object({
  username: z
    .string()
    .min(1, "用户名不能为空")
    .max(50, "用户名过长"),
  password: z
    .string()
    .min(6, "密码至少 6 位")
    .max(72, "密码过长"),
});

/** 注册：body（必须提供邮箱与验证码） */
export const registerSchema = z.object({
  username: z
    .string()
    .min(3, "用户名至少 3 个字符")
    .max(50, "用户名过长")
    .regex(/^[a-zA-Z0-9_]+$/, "用户名只能包含字母、数字、下划线"),
  password: z
    .string()
    .min(6, "密码至少 6 位")
    .max(72, "密码过长"),
  nickname: z.string().max(50, "昵称过长").optional(),
  email: z.string().email("邮箱格式不正确").min(1, "邮箱不能为空"),
  code: z.string().length(6, "验证码为 6 位数字").regex(/^\d{6}$/, "验证码格式不正确"),
});

/** 发送验证码：body */
export const sendCodeSchema = z.object({
  email: z.string().email("邮箱格式不正确").min(1, "邮箱不能为空"),
  type: z
    .enum(["register", "reset_password", "login"])
    .optional()
    .default("register"),
});

/** 修改密码：body */
export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, "旧密码不能为空"),
  newPassword: z
    .string()
    .min(6, "新密码至少 6 位")
    .max(72, "新密码过长"),
});

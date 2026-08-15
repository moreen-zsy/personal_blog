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

/** 注册：body */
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
  email: z.string().email("邮箱格式不正确").optional().or(z.literal("")),
});

/** 修改密码：body */
export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, "旧密码不能为空"),
  newPassword: z
    .string()
    .min(6, "新密码至少 6 位")
    .max(72, "新密码过长"),
});

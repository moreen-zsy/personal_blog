/**
 * 认证相关 schema（前后端共享，zod v4）
 *
 * 约定：
 * - 这里是唯一的认证校验真源：API 的 REST/tRPC 路由与 FlatUI 的登录注册表单都用它；
 * - 登录/注册以「后端契约为准」：登录用用户名，注册必须提供用户名 + 邮箱验证码；
 * - 错误文案即前端表单提示，修改文案等于修改两端 UI；
 * - zod v4 对字段缺失（undefined）报类型级错误，需在 z.string(消息) 上显式给中文，
 *   否则前后端都会显示英文默认文案（Invalid input: expected string...）。
 */
import { z } from "zod";

/** 登录：body */
export const loginSchema = z.object({
  username: z.string("用户名不能为空").min(1, "用户名不能为空").max(50, "用户名过长"),
  password: z.string("密码不能为空").min(6, "密码至少 6 位").max(72, "密码过长"),
});

/** 注册：body（必须提供邮箱与验证码） */
export const registerSchema = z.object({
  username: z
    .string("用户名不能为空")
    .min(3, "用户名至少 3 个字符")
    .max(50, "用户名过长")
    .regex(/^[a-zA-Z0-9_]+$/, "用户名只能包含字母、数字、下划线"),
  password: z.string("密码不能为空").min(6, "密码至少 6 位").max(72, "密码过长"),
  nickname: z.string().max(50, "昵称过长").optional(),
  // 必填→格式 两段式：undefined/空串先命中「不能为空」，格式错才报「格式不正确」
  email: z.string("邮箱不能为空").min(1, "邮箱不能为空").pipe(z.email("邮箱格式不正确")),
  code: z
    .string("验证码不能为空")
    .length(6, "验证码为 6 位数字")
    .regex(/^\d{6}$/, "验证码格式不正确"),
});

/** 发送验证码：body */
export const sendCodeSchema = z.object({
  email: z.string("邮箱不能为空").min(1, "邮箱不能为空").pipe(z.email("邮箱格式不正确")),
  type: z.enum(["register", "reset_password", "login"]).optional().default("register"),
});

/** 修改密码：body */
export const changePasswordSchema = z.object({
  oldPassword: z.string("旧密码不能为空").min(1, "旧密码不能为空"),
  newPassword: z.string("新密码不能为空").min(6, "新密码至少 6 位").max(72, "新密码过长"),
});

/* ---------- 推导类型：前端表单与后端 DTO 共用 ---------- */
export type LoginForm = z.infer<typeof loginSchema>;
export type RegisterForm = z.infer<typeof registerSchema>;
export type SendCodeForm = z.infer<typeof sendCodeSchema>;
export type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

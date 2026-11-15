/**
 * 用户相关路由的 zod 校验 schema
 */
import { z } from "zod";

/** 路径参数：正整数 id */
export const userIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "ID 必须是正整数")
    .transform((v) => BigInt(v)),
});

/** 用户分页查询 */
export const userListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  keyword: z.string().max(100).optional(),
  status: z.coerce.number().int().min(0).max(1).optional(),
  role: z.coerce.number().int().min(0).max(1).optional(),
});

/** 创建用户：body */
export const createUserSchema = z.object({
  username: z
    .string()
    .min(3, "用户名至少 3 个字符")
    .max(50)
    .regex(/^[a-zA-Z0-9_]+$/, "用户名只能包含字母、数字、下划线"),
  password: z.string().min(6, "密码至少 6 位").max(72),
  nickname: z.string().max(50).optional().or(z.literal("")),
  email: z.string().email("邮箱格式不正确").optional().or(z.literal("")),
  role: z.number().int().min(0).max(1).optional(),
});

/** 更新用户（自己资料）：可写字段（供 tRPC 组合 id 使用） */
export const updateUserFields = z.object({
  nickname: z.string().max(50).optional(),
  email: z.string().email("邮箱格式不正确").optional().or(z.literal("")),
  avatar: z.string().url("头像地址不合法").optional().or(z.literal("")),
  bio: z.string().max(500).optional().or(z.literal("")),
});

/** 更新用户（自己资料）：body */
export const updateUserSchema = updateUserFields.refine(
  (d) => Object.keys(d).length > 0,
  {
    message: "没有需要更新的字段",
  }
);

/** 更新用户状态：body */
export const updateUserStatusSchema = z.object({
  status: z.number().int().min(0).max(1, "状态只能为 0 或 1"),
});

/** 更新用户角色：body */
export const updateUserRoleSchema = z.object({
  role: z.number().int().min(0).max(1, "角色只能为 0 或 1"),
});

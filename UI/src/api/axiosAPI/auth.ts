/**
 * ### 认证接口 (Auth API)
 *
 * 对应后端路由: `/api/auth`
 *
 * | # | 方法   | 路径                 | 认证 | 描述           |
 * |---|--------|----------------------|------|----------------|
 * | 1 | POST   | `/auth/login`        | ❌   | 用户登录       |
 * | 2 | POST   | `/auth/send-code`    | ❌   | 发送邮箱验证码 |
 * | 3 | POST   | `/auth/register`     | ❌   | 用户注册       |
 * | 4 | GET    | `/auth/me`           | ✅   | 获取当前用户   |
 * | 5 | PUT    | `/auth/change-password` | ✅ | 修改密码     |
 */
import { axiosInstance } from "../axios_instance";

// ======================== 类型定义 ========================

/** 登录请求体 */
export interface LoginPayload {
    username: string;
    password: string;
}

/** 登录响应数据 */
export interface LoginResult {
    accessToken: string;
    refreshToken?: string;
    user: UserInfo;
}

/** 发送验证码请求体 */
export interface SendCodePayload {
    email: string;
    /** 注册 `register` / 重置密码 `reset_password` / 登录 `login`，默认 `register` */
    type?: "register" | "reset_password" | "login";
}

/** 注册请求体 */
export interface RegisterPayload {
    username: string;
    password: string;
    nickname?: string;
    email: string;
    /** 6 位数字验证码 */
    code: string;
}

/** 修改密码请求体 */
export interface ChangePasswordPayload {
    oldPassword: string;
    newPassword: string;
}

/** 用户信息 */
export interface UserInfo {
    id: number;
    username: string;
    nickname?: string;
    email?: string;
    avatar?: string;
    bio?: string;
    role: number;
    status: number;
}

// ======================== 接口方法 ========================

/**
 * 用户登录
 *
 * - 路径: `POST /api/auth/login`
 * - 认证: 无需认证
 *
 * @param data - `{ username, password }`
 * @returns 包含 `accessToken` 和用户信息
 */
export async function login(data: LoginPayload): Promise<LoginResult> {
    const res = await axiosInstance.post("/api/auth/login", data);
    return res.data;
}

/**
 * 发送邮箱验证码
 *
 * - 路径: `POST /api/auth/send-code`
 * - 认证: 无需认证
 *
 * @param data - `{ email, type? }`，`type` 默认为 `register`
 * @returns 操作结果（验证码已发送至邮箱）
 */
export async function sendCode(data: SendCodePayload): Promise<any> {
    return axiosInstance.post("/api/auth/send-code", data);
}

/**
 * 用户注册
 *
 * - 路径: `POST /api/auth/register`
 * - 认证: 无需认证
 * - 需要先调用 `sendCode` 获取验证码
 *
 * @param data - 注册信息（用户名、密码、邮箱、验证码必填）
 * @returns 注册成功后的用户信息
 */
export async function register(data: RegisterPayload): Promise<any> {
    return axiosInstance.post("/api/auth/register", data);
}

/**
 * 获取当前登录用户信息
 *
 * - 路径: `GET /api/auth/me`
 * - 认证: 需要认证（Bearer Token）
 *
 * @returns 当前用户完整信息
 */
export async function getCurrentUser(): Promise<UserInfo> {
    const res = await axiosInstance.get("/api/auth/me");
    return res.data;
}

/**
 * 修改密码
 *
 * - 路径: `PUT /api/auth/change-password`
 * - 认证: 需要认证（Bearer Token）
 *
 * @param data - `{ oldPassword, newPassword }`
 * @returns 操作结果
 */
export async function changePassword(
    data: ChangePasswordPayload
): Promise<any> {
    return axiosInstance.put("/api/auth/change-password", data);
}

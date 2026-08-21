/**
 * ### 认证相关 Composables
 *
 * 基于 `@tanstack/vue-query` 封装的认证数据请求。
 *
 * | # | 函数               | 类型     | 说明               |
 * |---|--------------------|----------|--------------------|
 * | 1 | `useLogin`         | mutation | 用户登录           |
 * | 2 | `useSendCode`      | mutation | 发送邮箱验证码     |
 * | 3 | `useRegister`      | mutation | 用户注册           |
 * | 4 | `useCurrentUser`   | query    | 获取当前用户信息   |
 * | 5 | `useChangePassword`| mutation | 修改密码           |
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import {
    login,
    sendCode,
    register,
    getCurrentUser,
    changePassword,
    type LoginPayload,
    type LoginResult,
    type SendCodePayload,
    type RegisterPayload,
    type ChangePasswordPayload,
} from "../../api/axiosAPI/auth";

// ======================== Query Composables ========================

/**
 * 获取当前登录用户信息
 *
 * - 需要有效的 `accessToken`
 * - 未登录时请求会失败，页面应据此判断登录状态
 * - `staleTime` 设为 5 分钟，减少重复请求
 */
export function useCurrentUser() {
    return useQuery({
        queryKey: ["auth", "me"],
        queryFn: () => getCurrentUser(),
        staleTime: 5 * 60 * 1000,
        retry: false,
    });
}

// ======================== Mutation Composables ========================

/**
 * 用户登录
 *
 * - 登录成功后自动刷新 `auth/me` 缓存以获取用户信息
 * - 调用方需自行将 `accessToken` 存入 `authStore`
 *
 * @example
 * ```ts
 * const { mutate, isPending } = useLogin();
 * mutate({ username: "admin", password: "123456" });
 * ```
 */
export function useLogin() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: LoginPayload) => login(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
        },
    });
}

/**
 * 发送邮箱验证码
 *
 * - 支持 `register`（注册）、`reset_password`（重置密码）、`login`（登录）三种类型
 * - 默认发送注册验证码
 */
export function useSendCode() {
    return useMutation({
        mutationFn: (data: SendCodePayload) => sendCode(data),
    });
}

/**
 * 用户注册
 *
 * - 注册前需先调用 `useSendCode` 获取验证码
 * - 注册成功后自动刷新用户信息缓存
 */
export function useRegister() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: RegisterPayload) => register(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["auth"] });
        },
    });
}

/**
 * 修改密码
 *
 * - 需要认证
 * - 修改成功后建议重新登录
 */
export function useChangePassword() {
    return useMutation({
        mutationFn: (data: ChangePasswordPayload) => changePassword(data),
    });
}

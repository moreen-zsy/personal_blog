/** 请求上下文中的登录用户（与旧版 JWT 载荷一致） */
export interface AuthUser {
    id: number;
    username: string;
    role: number;
}

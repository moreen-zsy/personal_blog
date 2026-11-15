/**
 * 轻量登录态存储
 *
 * FlatUI 没有引入 Pinia，这里用模块级 reactive 单例实现同样的能力：
 *  - token 持久化到 localStorage，刷新页面后仍保持登录
 *  - tRPC 的 httpBatchLink 在每次请求时同步读取 token
 *  - 组件里通过 useAuthStore() 拿到同一份状态
 */
import { reactive } from "vue";

export interface AuthUser {
  id: number;
  username: string;
  nickname?: string | null;
  email?: string | null;
  avatar?: string | null;
  role: number;
}

const TOKEN_KEY = "blog.auth.token";
const USER_KEY = "blog.auth.user";

const storage = typeof localStorage === "undefined" ? null : localStorage;

function readUser(): AuthUser | null {
  const raw = storage?.getItem(USER_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    storage?.removeItem(USER_KEY);
    return null;
  }
}

// 响应对象reactive()
const state = reactive<{
  token: string;
  user: AuthUser | null;
}>({
  token: storage?.getItem(TOKEN_KEY) ?? "",
  user: readUser(),
});

function setAuth(token: string, user: AuthUser): void {
  state.token = token;
  state.user = user;
  storage?.setItem(TOKEN_KEY, token);
  storage?.setItem(USER_KEY, JSON.stringify(user));
}

function clearAuth(): void {
  state.token = "";
  state.user = null;
  storage?.removeItem(TOKEN_KEY);
  storage?.removeItem(USER_KEY);
}

const store = {
  get token(): string {
    return state.token;
  },
  get user(): AuthUser | null {
    return state.user;
  },
  // getter 解包成原始布尔值：模板 v-if 与脚本判断拿到的都是真布尔，
  // 且读取 state 时自动收集依赖，响应性不丢
  get isLoggedIn(): boolean {
    return Boolean(state.token);
  },
  get isAdmin(): boolean {
    return state.user?.role === 0;
  },
  setAuth,
  clearAuth,
};

export function useAuthStore() {
  return store;
}

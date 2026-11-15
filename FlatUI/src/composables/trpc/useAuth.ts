// composables/trpc/useAuth.ts
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { trpc } from "@/lib/trpc";
import { qk } from "@/lib/queryKeys";
import { useAuthStore } from "@/stores/authStore";
import type { RouterInputs } from "@/lib/trpc-types";

export function useLogin() {
  const queryClient = useQueryClient();
  const authStore = useAuthStore();

  return useMutation({
    mutationFn: (input: RouterInputs["auth"]["login"]) =>
      trpc.auth.login.mutate(input),
    onSuccess: ({ token, user }) => {
      // 持久化 token，后续请求由 httpBatchLink.headers() 自动携带
      authStore.setAuth(token, user);
      // 登录后刷新“当前用户”
      queryClient.invalidateQueries({ queryKey: qk.auth.me });
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  const authStore = useAuthStore();

  return useMutation({
    mutationFn: (input: RouterInputs["auth"]["register"]) =>
      trpc.auth.register.mutate(input),
    onSuccess: ({ token, user }) => {
      // 后端注册成功后直接签发 token，等价于自动登录
      authStore.setAuth(token, user);
      queryClient.invalidateQueries({ queryKey: qk.auth.me });
    },
  });
}

export function useSendCode() {
  return useMutation({
    mutationFn: (input: RouterInputs["auth"]["sendCode"]) =>
      trpc.auth.sendCode.mutate(input),
  });
}

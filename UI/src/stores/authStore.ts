import { defineStore } from "pinia";
import { computed, ref } from "vue";

export const useAuthStore = defineStore("auth", () => {
    const accessToken = ref(localStorage.getItem("access_token"));
    const refreshTokenValue = ref(localStorage.getItem("refresh_token"));
    const user = ref<{ id: string; name: string } | null>(null);
    // ！！这是逻辑非用了两次，将任意值转换为布尔值。
    const isLoggedIn = computed(() => !!accessToken.value);

    const setTokens = (access: string, refresh: string) => {
        accessToken.value = access;
        refreshTokenValue.value = refresh;
        localStorage.setItem("access_token", access);
        localStorage.setItem("refresh_token", refresh);
    };
    /**目前token刷新机制没有设计，只有用户登出功能。 */
    // const refreshToken = async () => {
    //     // 从后端刷新token
    //     const { data } = await fetch("api/refresh");
    //     setTokens(data.access_token, data.refresh_token);
    //     return;
    // };

    const logout = () => {
        accessToken.value = null;
        refreshTokenValue.value = null;
        user.value = null;
        // 用户登出
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
    };

    return {
        accessToken,
        user,
        isLoggedIn,
        setTokens,
        // refreshToken,
        logout,
    };
});

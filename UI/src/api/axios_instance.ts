import axios, {
    AxiosError,
    type AxiosInstance,
    type AxiosResponse,
    type InternalAxiosRequestConfig,
} from "axios";
import { useAuthStore } from "../stores/authStore";
import { BusinessError, type ApiResponse } from "./type";

const axiosInstance: AxiosInstance = axios.create({
    baseURL: "http://localhost:4599",
    timeout: 15000,
    headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
    },
});

//状态管理（模块级，避免闭包陷阱）, 文件下载进度管理。
//let loadingInstance:ReturnType<typeof>

// 请求拦截器
axiosInstance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        //附加token
        const authStore = useAuthStore();
        if (authStore.accessToken) {
            config.headers.Authorization = `Bearer ${authStore.accessToken}`;
        }
        //GET请求添加时间戳防止304缓存
        if (config.method?.toUpperCase() === "GET") {
            config.params = {
                ...config.params,
                _t: Date.now(),
            };
        }
        //请求去重，交给tanstack_query

        // 自动loding

        // 开发环境日志

        return config;
    },
    (err) => Promise.reject(err)
);

//响应拦截器, token 过期自动刷新， 统一错误显示，
axiosInstance.interceptors.response.use(
    //AxiosResponse<T, D>, data: T, 自定义data类型
    (response: AxiosResponse<ApiResponse>) => {
        // 文件流直接放行
        const disposition = response.headers["content-disposition"] as string;
        if (disposition?.includes("attachment")) {
            return response as any;
        }

        // 业务码校验（后端成功码为 0）
        const { code, data, message } = response.data;

        if (code !== 0) {
            //抛出错误提示
            return Promise.reject(new BusinessError(code, message, data));
        }
        // 直接将data返回，之后的代码注意不用解构。
        return data;
    },
    async (error: AxiosError<ApiResponse>) => {
        //取消请求不弹错误
        if (axios.isCancel(error)) {
            console.log("Request cancelled", error.message);
            return Promise.reject(error);
        }
        const status = error.response?.status;
        const message = error.response?.data.message;
        //token自动刷新
        const config = error.config as InternalAxiosRequestConfig & {
            _retry?: boolean;
        };
        if (status === 401 && config && !config._retry) {
            config._retry = true;
            try {
                const authStore = useAuthStore();
                //刷新token
                // await authStore.refreshStore()

                //重试请求
                //return axiosInstance(error.config)
            } catch {
                useAuthStore().logout();
                window.location.href = "/login";
                return Promise.reject(error);
            }
        }
        const mseMap: Record<number, string> = {
            400: message || "请求参数错误",
            403: "没有权限访问该资源",
            404: "请求的资源不存在",
            409: message || "资源冲突",
            422: message || "参数校验失败",
            429: "请求过于频繁，请稍后再试",
            500: "服务器内部错误",
            502: "网关错误",
            503: "服务暂不可用",
        };
        // ElMessage.error(msgMap[status])
        return Promise.reject(error);
    }
);
// ─── 扩展 AxiosRequestConfig 类型 ─────────
declare module "axios" {
    interface AxiosRequestConfig {
        showLoading?: boolean;
        metadata?: { startTime: number };
        _retry?: boolean;
    }
}

export { axiosInstance };

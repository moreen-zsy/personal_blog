import { createApp } from "vue";
import App from "./App.vue";

import "./style.css";
import router from "./routes/index.ts";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { createPinia } from "pinia";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 1000 * 60 * 5, //数据在5分钟，内视为新鲜。
            refetchOnWindowFocus: true, // 切回页面自动刷新
            retry: 1, // 请求失败时重试1次。
        },
    },
});
const pinia = createPinia();
const app = createApp(App);
/**config： router, pinia  */
app.use(pinia);
app.use(router);

app.use(VueQueryPlugin, { queryClient });

app.mount("#app");

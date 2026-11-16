import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

// 后端地址：dev/preview 时把接口请求转发过去，避免被 SPA fallback 改成 index.html
const API_TARGET = process.env.VITE_API_PROXY_TARGET || "http://127.0.0.1:4599";

const proxy = {
  "/api": { target: API_TARGET, changeOrigin: true },
  "/trpc": { target: API_TARGET, changeOrigin: true },
  "/uploads": { target: API_TARGET, changeOrigin: true },
};

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  plugins: [vue(), tailwindcss()],
  server: { proxy },
  preview: { proxy },
});

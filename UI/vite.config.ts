import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

// https://vite.dev/config/
export default defineConfig({
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
            "#": fileURLToPath(new URL("./public", import.meta.url)),
        },
    },
    plugins: [vue(), tailwindcss()],
    build: {
        rolldownOptions: {
            output: {
                //已经弃用
                // manualChunks(id) {
                //   //将icons单独打印为单一文件
                //   if (id.includes("/icons/") && id.endsWith(".vue")) return "icons";

                //   if (id.includes("/node_modules/")) return "vendor";
                // },
                entryFileNames: "js/[name]-[hash].js",

                dir: "dist",
                cleanDir: true,
                // 异步 chunk
                chunkFileNames: (chunkInfo) => {
                    const name = chunkInfo.name;
                    if (name === "vendor") return "js/vendor/[name]-[hash].js";
                    if (name === "icons") return "js/icons/[name]-[hash].js";
                    if (name.startsWith("async-"))
                        return "js/async/[name]-[hash].js";
                    return "js/chunks/[name]-[hash].js";
                },

                // 静态资源（Rolldown 只支持字符串模式，不支持函数）
                assetFileNames: "assets/[name]-[hash][extname]",

                //新版代码分割选项
                codeSplitting: {
                    minSize: 200000,
                    maxSize: 500000,
                    groups: [
                        {
                            name: "vendor",
                            test: "/node_modules/",
                        },
                        {
                            name: "icons",
                            test: "/icons/",
                        },
                    ],
                },
            },
        },
    },
});

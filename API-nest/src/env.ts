/**
 * 环境变量引导（必须在加载任何业务模块之前执行）
 *
 * 对齐旧版 API/src/index.ts：按 NODE_ENV 加载工作区根目录的
 * .env.development / .env.production（dotenvx，支持加密值）。
 */
import { config } from "@dotenvx/dotenvx";
import path from "path";

const envFile =
    process.env.NODE_ENV === "production"
        ? ".env.production"
        : ".env.development";

// src/env.ts → API-nest/src → 仓库根目录（dist 构建后为 API-nest/dist，层级一致）
const rootDir = path.resolve(__dirname, "..", "..");

config({ path: path.join(rootDir, envFile) });

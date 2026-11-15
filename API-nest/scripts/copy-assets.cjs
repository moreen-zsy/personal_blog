/**
 * 构建后处理：tsc 不复制非 TS 资源，把 CJS 模型引导与数据库配置拷贝到 dist。
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const copies = [
    ["src/models/index.cjs", "dist/models/index.cjs"],
    ["src/config/config.json", "dist/config/config.json"],
];

for (const [from, to] of copies) {
    const src = path.join(root, from);
    const dst = path.join(root, to);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
}
console.log("[copy-assets] dist 静态资源已复制");

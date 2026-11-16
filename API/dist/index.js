import { createRequire as _createRequire } from "module";
const __require = _createRequire(import.meta.url);
import app from "./app.js";
const db = __require("./types/index.cjs");
const { sequelize } = db;
const PORT = process.env.PORT || 3000;
// 数据库连接后启动服务
sequelize
    .authenticate()
    .then(() => {
    console.log("Database connected.");
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
    console.log("http://localhost:3000");
})
    .catch((err) => {
    console.error("Database connection failed:", err);
    process.exit(1);
});

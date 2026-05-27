import { config } from "@dotenvx/dotenvx";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../..");
const envFile =
  process.env.NODE_ENV === "production"
    ? path.join(rootDir, ".env.production")
    : path.join(rootDir, ".env.development");

config({ path: envFile });

import app from "./app.js";
import db = require("./models/index.cjs");

const { sequelize } = db;

const PORT = process.env.PORT || 3000;

// 数据库连接后启动服务
sequelize
  .authenticate()
  .then(() => {
    console.log("Database connected.");
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`http://localhost:${PORT}`);
    });
  })
  .catch((err: Error) => {
    console.error("Database connection failed:", err);
    process.exit(1);
  });

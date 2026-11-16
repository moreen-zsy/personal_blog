"use strict";

const fs = require("fs");
const path = require("path");
const Sequelize = require("sequelize");
const process = require("process");

// 当前文件名，用于后续排除自身
const basename = path.basename(__filename);

// 根据环境变量选择配置，默认使用 development
const env = process.env.NODE_ENV || "development";

// 加载对应环境的配置文件
const fileConfig =
  require(__dirname + "/../config/config.json")[env] ||
  require(__dirname + "/../config/config.json").development;

// 环境变量优先，config.json 仅作为本地开发的兜底
const config = {
  ...fileConfig,
  host: process.env.DB_HOST || fileConfig.host,
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : fileConfig.port,
  database: process.env.DB_NAME || fileConfig.database,
  username: process.env.DB_USER || fileConfig.username,
  password: process.env.DB_PASSWORD ?? fileConfig.password,
  logging: env === "production" ? false : fileConfig.logging,
};

// 用于存储所有模型和 Sequelize 实例的容器
const db = {};

let sequelize;

// 如果配置中指定了 use_env_variable，则从环境变量读取连接字符串
if (config.use_env_variable) {
  sequelize = new Sequelize(process.env[config.use_env_variable], config);
} else {
  // 否则使用配置中的 database、username、password
  sequelize = new Sequelize(
    config.database,
    config.username,
    config.password,
    config
  );
}

// 读取当前目录下所有模型文件，排除隐藏文件、自身、非 .ts/.js 文件和测试文件
fs.readdirSync(__dirname)
  .filter((file) => {
    return (
      file.indexOf(".") !== 0 &&
      file !== basename &&
      (file.slice(-3) === ".js" || file.slice(-3) === ".ts" || file.slice(-4) === ".cjs") &&
      file.indexOf(".test.js") === -1 &&
      file.indexOf(".test.ts") === -1
    );
  })
  .forEach((file) => {
    // 导入模型文件，传入 sequelize 实例和 DataTypes
    const modelPath = path.join(__dirname, file);
    let modelModule = require(modelPath);
    // 处理 ESM 默认导出
    const modelDef = typeof modelModule === "function" ? modelModule : modelModule.default;
    const model = modelDef(sequelize, Sequelize.DataTypes);
    db[model.name] = model;
  });

// 遍历所有模型，建立模型之间的关联关系（如果定义了 associate 方法）
Object.keys(db).forEach((modelName) => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

// 将 sequelize 实例和 Sequelize 类挂载到 db 对象上，方便外部调用
db.sequelize = sequelize;
db.Sequelize = Sequelize;

// 导出 db 对象，包含所有模型和 sequelize 实例
module.exports = db;

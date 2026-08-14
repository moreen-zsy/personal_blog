# Sequelize CLI 使用指南

## 初始化

```bash
npx sequelize-cli init
```

生成目录结构：

- `config/` — 数据库配置文件
- `models/` — 模型文件目录
- `migrations/` — 迁移文件目录
- `seeders/` — 种子数据目录

## 数据库操作

| 命令                          | 作用       |
| ----------------------------- | ---------- |
| `npx sequelize-cli db:create` | 创建数据库 |
| `npx sequelize-cli db:drop`   | 删除数据库 |

## 模型与迁移

### 自动生成模型 + 迁移

```bash
npx sequelize-cli model:generate \
  --name User \
  --attributes username:string,email:string,password:string
```

这会同时创建：

- `models/user.js` — 模型定义
- `migrations/xxxxxx-create-user.js` — 对应的迁移文件

### 仅创建迁移（修改表结构）

```bash
npx sequelize-cli migration:generate --name add-age-to-user
```

### 执行迁移

| 命令                                    | 作用                 |
| --------------------------------------- | -------------------- |
| `npx sequelize-cli db:migrate`          | 执行所有待执行的迁移 |
| `npx sequelize-cli db:migrate:undo`     | 回滚最近一次迁移     |
| `npx sequelize-cli db:migrate:undo:all` | 回滚所有迁移         |

## 种子数据

### 创建种子文件

```bash
npx sequelize-cli seed:generate --name demo-users
```

### 执行种子

| 命令                                              | 作用         |
| ------------------------------------------------- | ------------ |
| `npx sequelize-cli db:seed:all`                   | 执行所有种子 |
| `npx sequelize-cli db:seed --seed xxx-demo-users` | 执行指定种子 |
| `npx sequelize-cli db:seed:undo:all`              | 回滚所有种子 |

## 迁移文件示例

```js
"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Users", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      username: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING,
        unique: true,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("Users");
  },
};
```

## 模型文件示例

```js
"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    // 定义模型关联
    static associate(models) {
      // User.hasMany(models.Post);
    }
  }

  User.init(
    {
      username: DataTypes.STRING,
      email: DataTypes.STRING,
    },
    {
      sequelize,
      modelName: "User",
      tableName: "Users",
    }
  );

  return User;
};
```

## 配置 `.sequelizerc`（可选）

自定义 CLI 使用的路径，在项目根目录创建：

```js
const path = require("path");

module.exports = {
  config: path.resolve("config", "database.json"),
  "models-path": path.resolve("db", "models"),
  "seeders-path": path.resolve("db", "seeders"),
  "migrations-path": path.resolve("db", "migrations"),
};
```

## 注意事项

- 本项目使用 ESM (`"type": "module"`)，但 Sequelize CLI 生成的文件为 CommonJS，需保持 `.cjs` 后缀或在 `.sequelizerc` 中配置
- 配置文件 `config/config.json` 需根据实际环境修改数据库连接信息
- 生产环境建议使用环境变量管理数据库密码，可在配置中使用 `use_env_variable`

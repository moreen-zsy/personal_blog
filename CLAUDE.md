# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

这是一个基于 Express.js 的个人博客项目。

## Common Commands

```bash
# 安装依赖
npm install

# 启动开发服务器（热重载）
npm run dev

# 启动生产服务器
npm start

# 运行测试
npm test

# API（NestJS 重构版 API-nest/）常用命令
bun run start:dev        # 开发启动
bun run build:api        # 生产构建
bun run test             # Jest 测试（单测 + e2e）
```

## Project Structure

```
├── app.js              # Express 应用入口
├── routes/             # 路由定义
│   └── index.js        # 主路由
├── views/              # 模板文件
│   └── index.ejs       # 首页模板
├── public/             # 静态资源
├── package.json        # 项目配置
└── node_modules/       # 依赖包
```

## API-nest（NestJS 重构版 API，当前默认后端）

- 位置：`API-nest/`，workspace 包 `@blog/api-nest`，详见 `API-nest/README.md`
- 由 `API/`（Express + Bun）重构而来：HTTP 层为 NestJS（控制器/守卫/zod 管道/响应拦截器/异常过滤器），
  业务与数据层（services/dao/models/trpc）自 `API/` 平移，响应契约完全兼容
- REST 挂载在 `/api/*`，tRPC 在 `/trpc/*`，Swagger 在 `/api-docs`
- 测试：`bun run test`（Jest + ts-jest + supertest，数据层 mock）
- 旧版 `API/` 保留，通过 `bun run start:dev:legacy` 运行

## Technology Stack

- **Backend**: Express.js
- **Template Engine**: EJS
- **Development**: nodemon（热重载）

## Key Files

- `app.js` - Express 应用配置，中间件注册，路由挂载
- `routes/index.js` - 博客首页及文章路由
- `views/` - EJS 模板目录

## Development Notes

- 开发服务器使用 `nodemon`，修改文件后自动重启
- 静态文件托管在 `public/` 目录
- 模板引擎使用 EJS，视图文件放在 `views/` 目录

##

bun/vite 自动使用dotenv，加载环境变量 。

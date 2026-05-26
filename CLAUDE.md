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

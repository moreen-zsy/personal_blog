# 生产镜像：Bun 直接运行 TypeScript 源码，不需要预编译产物
FROM oven/bun:1.4.2-alpine

WORKDIR /app

# 先只拷贝依赖清单，利用构建缓存
COPY package.json bun.lock ./
COPY shared/package.json ./shared/
COPY API/package.json ./API/
COPY API-nest/package.json ./API-nest/
COPY UI/package.json ./UI/
COPY FlatUI/package.json ./FlatUI/

# 只安装 api 工作区及其依赖（含 workspace:@blog/shared）
RUN bun install --frozen-lockfile --production --filter @blog/api

# 运行所需的源码
COPY shared ./shared
COPY API ./API

WORKDIR /app/API

ENV NODE_ENV=production
EXPOSE 4599

CMD ["bun", "run", "src/index.ts", "--env", "production"]

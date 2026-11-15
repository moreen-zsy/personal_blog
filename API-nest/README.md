# @blog/api-nest

个人博客 API 的 **NestJS 重构版**，由 `API/`（Express + Bun）迁移而来。

- HTTP 层完全 NestJS 化：控制器、守卫、管道、拦截器、异常过滤器
- 基础设施同样 NestJS 化：`@nestjs/cache-manager`（Redis store）、`RedisModule` 依赖注入、
  `@nestjs/swagger` 文档，不再依赖 Express 中间件实现
- 业务/数据层从 `API/` 平移（services / dao / models / config / utils / trpc），保持单一实现
- **响应契约与旧版完全兼容**（`{code, message, data?, pagination?}`、`{code, message, errorCode?}`），前端（UI / FlatUI）零适配
- tRPC 路由（`/trpc/*`）原样保留，前端 tRPC 调用不受影响

## 常用命令

```bash
bun install              # 安装依赖（workspace 根目录执行）
bun run start:dev        # 开发启动（bun 原生运行 + --watch 热重载）
bun run build            # 生产构建（tsc → dist/）
bun run start:prod       # 生产启动（node dist/main.js，加载 .env.production）
bun run test             # Jest 测试（单测 + e2e）
bun run typecheck        # tsc --noEmit
```

> 开发启动必须用 **bun**（或根目录 `bun run start:dev`），不要用 `npm run`：
> 依赖是 bun 隔离安装的，npm 的 PATH 拿不到 `node_modules/.bin`；
> 且源码统一使用 ESM 风格相对导入（`./env.js`），只有 bun 会自动解析到 `.ts`。

启动顺序与旧版 `API/src/index.ts` 一致：加载环境变量 → Redis 连接 → MySQL 校验 →
Meilisearch 索引初始化（失败不阻断）→ 监听 `PORT`（默认 3000）。

## 目录结构

```
src/
├── main.ts              # 引导：启动自检（Redis → MySQL → Meilisearch → 监听）
├── app.module.ts        # 根模块（基础设施 + 12 个领域模块 + APP_GUARD/APP_INTERCEPTOR）
├── app.setup.ts         # 横切装配（main 与 e2e 共用）
├── swagger.ts           # Swagger 文档描述（/api-docs）
├── env.ts               # dotenvx 环境变量引导（.env.development/.env.production）
├── common/              # 响应封装/拦截器、异常过滤器、zod 管道、守卫、装饰器
│   ├── redis.module.ts        # 全局 Redis 连接（REDIS_CLIENT）
│   ├── redis-cache.store.ts   # cache-manager 的 Redis store
│   ├── redis-cache.module.ts  # 全局缓存模块（CacheModule + CacheService + 清理拦截器）
│   ├── app-cache.interceptor.ts   # 响应缓存键规则
│   ├── clear-cache.interceptor.ts # @ClearCache 失效
│   └── swagger.ts             # zod → JSON Schema、统一响应包装注解
├── modules/<domain>/    # 每个领域：*.controller.ts + *.service.ts（Nest 包装）+ *.module.ts
├── services/ dao/ models/ config/ utils/ trpc/   # 自 API/ 平移的业务与数据层
test/
├── unit/                # 横切层与业务单测（mock dao/emailCode）
├── e2e/                 # supertest 全链路测试（mock 数据层/Redis/Meili）
└── mocks/               # 内存 Redis、内存缓存、meilisearch 测试桩
```

## 请求校验

复用 `@blog/shared/schema/*`（zod）。校验语义与旧版 `validate` 中间件一致：

- body → 校验并返回解析后的数据（coerce/剥离未知字段）
- query / params → 仅校验、控制器消费原始值
- 失败 → `400 { code: 400, message: "参数校验失败", errors: [{field, message}] }`

## 认证与授权

| 装饰器               | 行为（对应旧版中间件）                     |
| -------------------- | ------------------------------------------ |
| `@Public()`          | 跳过登录校验（旧版不挂 `authenticate`）    |
| `@OptionalAuth()`    | 解析 token 但不拦截（旧版 `optionalAuth`） |
| `@Roles(ROLE.ADMIN)` | 需要管理员（旧版 `requireAdmin`）          |
| `@CurrentUser()`     | 注入当前登录用户                           |

## 缓存

基于 **`@nestjs/cache-manager`**（底层存储为 Redis，`CacheManagerStore` 自实现于
`src/common/redis-cache.store.ts`，经 `KeyvAdapter` 注册，不引入 `cache-manager-redis-*`）：

| 能力         | 使用方式                                                                 |
| ------------ | ------------------------------------------------------------------------ |
| 响应缓存     | `@CacheTTL(秒)` / `@CacheTTL(秒, key)`，由 `AppCacheInterceptor` 执行    |
| 缓存失效     | `@ClearCache(patterns)`，由 `ClearCacheInterceptor` 在请求成功后异步清理 |
| 手动读写缓存 | 注入 `CacheService`（`get`/`set`/`del`）                                 |

缓存键规则 `api:<method>:<originalUrl>`（与旧版 `cacheResponse` 一致，可复用旧缓存数据），
`@CacheTTL(秒, key)` 时追加业务维度，如 slug 详情 `api:GET:/api/articles/slug:xxx:xxx`。
Redis 不可用时读写降级为缓存穿透（请求直连数据库，与旧版兜底一致）。

> `@nestjs/cache-manager` 只发布 ESM 产物，Jest 的 CJS 环境无法解析，
> 测试通过 `moduleNameMapper` 映射到 `test/mocks/nestjs-cache-manager.mock.ts`（等价语义的内存实现）。

## Redis

`RedisModule`（全局）在启动时建立连接并提供 `REDIS_CLIENT` 令牌：

```ts
constructor(@Inject(REDIS_CLIENT) private readonly redis: RedisClient) {}
```

健康检查、验证码、tRPC context 等仍需按需获取客户端的场景继续使用 `getClient()`
（单例，已连接时直接复用）。

## Swagger

`/api-docs` 由控制器注解生成（`src/swagger.ts` 统一描述/安全定义，`configureApp` 内挂载）：

- `@ApiOperation` 每个接口都有 summary/description
- 查询参数与请求体用 `toSwaggerSchema(zodSchema)` 从 `@blog/shared/schema/*` 推导，
  文档与运行时校验同一真源；`fieldOf(schema, "page")` 复用单个字段定义给 `@ApiQuery`
- 响应统一用 `ApiWrappedResponse` / `ApiPaginationResponse` 包装成 `{code,message,data,pagination?}`
- 错误用 `ApiErrorResponses(400, 401, 403, 404)` 声明
- 需要登录的接口加 `@ApiBearerAuth()`；Swagger UI 支持 `persistAuthorization`

## 测试

```bash
bun run test          # 10 个套件 / 64 个用例
```

- 单测：Zod 管道、响应拦截器、异常过滤器、Jwt/Roles 守卫、缓存键规则与命中重放、authService 业务分支
- e2e：登录/注册/改密全链路、分页信封、响应缓存命中与失效、401/403/404 语义、健康检查、Swagger 文档完整性
- 数据层 mock（dao / 内存 Redis / 内存缓存 / meilisearch 桩），不依赖外部基础设施

## 与旧版的行为差异（有意为之）

1. `/api/health`：Redis 健康哈希为空时回源探测（旧版空哈希恒返回 false/false）
2. 评论发表/回复：携带有效 token 时记录用户（旧版该路由完全忽略 token；匿名评论不受影响）
3. Redis 不可用时缓存自动降级直连数据库（旧版请求会挂起）
4. 校验/守卫的错误语义、消息文案、errorCode 与旧版逐条对齐

# Express 中间件使用指南

本文档介绍项目中四个核心中间件的具体用法：`helmet`、`cors`、`compression`、`morgan`。

---

## 1. Helmet — 安全头部

**作用**：自动设置 15+ 个 HTTP 安全响应头，防御常见 Web 攻击（XSS、点击劫持、MIME 嗅探等）。

**安装**：已包含在依赖中 (`helmet`)

### 基础用法

```typescript
import helmet from 'helmet';
import express from 'express';

const app = express();

// 使用默认配置（推荐）
app.use(helmet());
```

### 常用配置选项

```typescript
app.use(helmet({
  // 内容安全策略 — 限制资源加载来源，防御 XSS
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],  // 允许内联样式
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],     // 允许 HTTPS 图片
      connectSrc: ["'self'", "https://api.example.com"],
    },
  },

  // 是否允许在 iframe 中嵌入（防御点击劫持）
  // false = 禁止嵌入, { action: 'deny' } = 同 false
  // { action: 'sameorigin' } = 仅同域可嵌入
  frameguard: { action: 'deny' },

  // 隐藏 X-Powered-By 头（避免暴露 Express）
  hidePoweredBy: true,

  // HSTS — 强制 HTTPS（生产环境建议开启）
  hsts: {
    maxAge: 31536000,        // 1年，单位秒
    includeSubDomains: true, // 包含子域名
    preload: true,           // 加入浏览器预加载列表
  },

  // 禁用 DNS 预读取（隐私保护）
  dnsPrefetchControl: { allow: false },

  // 禁止 MIME 类型嗅探
  noSniff: true,

  // 引用策略 — 控制 referrer 信息传递
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
```

### 博客场景建议

```typescript
// 个人博客通常需要允许图片外链和富文本编辑器
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],  // 博客文章内联样式
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],  // 允许图床外链
      fontSrc: ["'self'", "https:"],
    },
  },
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // 允许图片跨域引用
}));
```

---

## 2. CORS — 跨域资源共享

**作用**：控制哪些域名可以访问你的 API，处理浏览器的同源策略限制。

**安装**：已包含在依赖中 (`cors`)

### 基础用法

```typescript
import cors from 'cors';

// 允许所有来源（开发环境）
app.use(cors());

// 等价于
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
```

### 生产环境配置

```typescript
// 白名单模式（生产环境推荐）
const allowedOrigins = [
  'https://your-blog.com',
  'https://admin.your-blog.com',
  'http://localhost:5173',  // 本地开发
];

app.use(cors({
  origin: (origin, callback) => {
    // 允许无 origin 的请求（如 Postman、curl）
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('不允许的跨域来源'));
    }
  },

  // 允许携带凭证（cookies、authorization headers）
  credentials: true,

  // 允许的 HTTP 方法
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],

  // 允许的请求头
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],

  // 暴露给前端的响应头
  exposedHeaders: ['X-Total-Count', 'X-Page-Count'],
}));
```

### 动态配置示例

```typescript
// 根据环境切换
const corsOptions = {
  origin: process.env.NODE_ENV === 'production'
    ? ['https://your-blog.com']
    : ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
};

app.use(cors(corsOptions));
```

---

## 3. Compression — 响应压缩

**作用**：使用 gzip/deflate 压缩 HTTP 响应体，减少传输大小（通常减少 60-80%）。

**安装**：已包含在依赖中 (`compression`)

### 基础用法

```typescript
import compression from 'compression';

// 使用默认配置
app.use(compression());
```

### 常用配置

```typescript
app.use(compression({
  // 压缩级别：1（最快）~ 9（最小），默认 6
  level: 6,

  // 最小压缩大小（字节），小于此值不压缩
  threshold: 1024,  // 1KB

  // 自定义过滤 — 决定哪些响应需要压缩
  filter: (req, res) => {
    // 不压缩图片/视频（本身已压缩）
    if (req.path.match(/\.(jpg|jpeg|png|gif|webp|mp4|zip)$/)) {
      return false;
    }
    // 使用默认过滤逻辑
    return compression.filter(req, res);
  },

  // 仅压缩这些 MIME 类型
  // 默认包含 text/*, application/json 等
}));
```

### 高级：按路由控制

```typescript
// 仅压缩 API 响应
app.use('/api', compression());

// 或排除特定路由
app.use((req, res, next) => {
  if (req.path.startsWith('/uploads')) {
    return next();
  }
  compression()(req, res, next);
});
```

---

## 4. Morgan — HTTP 请求日志

**作用**：记录每个 HTTP 请求的详细信息（方法、URL、状态码、响应时间等）。

**安装**：已包含在依赖中 (`morgan`)

### 基础用法

```typescript
import morgan from 'morgan';

// 预设格式
app.use(morgan('dev'));      // 开发环境：彩色、简洁
app.use(morgan('combined')); // 生产环境：完整信息（Apache 标准格式）
app.use(morgan('common'));   // 标准格式（无 referrer 和 user-agent）
app.use(morgan('short'));    // 简短格式
app.use(morgan('tiny'));     // 极简格式
```

### 预设格式输出示例

```
// dev
GET /api/posts 200 15.234 ms - 1234

// combined
::1 - - [26/May/2026:08:30:45 +0000] "GET /api/posts HTTP/1.1" 200 1234 "http://localhost:5173/" "Mozilla/5.0..."

// common
::1 - - [26/May/2026:08:30:45 +0000] "GET /api/posts HTTP/1.1" 200 1234
```

### 自定义格式

```typescript
// 自定义格式字符串
// :method :url :status :response-time ms - :res[content-length]
morgan.format('blog', ':method :url :status :response-time ms - :res[content-length]');
app.use(morgan('blog'));

// 使用 Token 自定义
morgan.token('body', (req: any) => JSON.stringify(req.body));
morgan.token('user', (req: any) => req.user?.id || 'anonymous');
morgan.token('local-time', () => new Date().toLocaleString('zh-CN'));

app.use(morgan(':local-time | :user | :method :url :status | :response-time ms'));
// 输出：2026/5/26 16:30:45 | anonymous | GET /api/posts 200 | 15.234 ms
```

### 生产环境：写入日志文件

```typescript
import fs from 'fs';
import path from 'path';

// 创建日志目录
const logDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// 访问日志
const accessLogStream = fs.createWriteStream(
  path.join(logDir, 'access.log'),
  { flags: 'a' }  // 追加模式
);

// 错误日志单独记录
const errorLogStream = fs.createWriteStream(
  path.join(logDir, 'error.log'),
  { flags: 'a' }
);

// 开发环境输出到控制台
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  // 生产环境写入文件
  app.use(morgan('combined', { stream: accessLogStream }));

  // 仅记录 4xx/5xx 错误
  app.use(morgan('combined', {
    stream: errorLogStream,
    skip: (req, res) => res.statusCode < 400,
  }));
}
```

### 条件记录

```typescript
// 跳过静态资源请求
app.use(morgan('dev', {
  skip: (req) => req.url.startsWith('/uploads') || req.url.startsWith('/static'),
}));

// 仅记录 API 请求
app.use('/api', morgan('dev'));
```

---

## 5. 组合使用示例

```typescript
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';

const app = express();

// 1. 安全头部 — 最先加载
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// 2. CORS — 处理跨域
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173'],
  credentials: true,
}));

// 3. 压缩 — 减少传输体积
app.use(compression({ level: 6, threshold: 1024 }));

// 4. 请求日志 — 记录请求信息
app.use(morgan(process.env.NODE_ENV === 'development' ? 'dev' : 'combined'));

// 5. 解析请求体（配合 Morgan 的 body token）
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 路由...
```

---

## 6. 快速参考表

| 中间件 | 核心作用 | 生产环境必须？ | 性能影响 |
|--------|----------|----------------|----------|
| `helmet` | 设置安全 HTTP 头 | ✅ 强烈建议 | 极低 |
| `cors` | 跨域控制 | ✅ API 服务必须 | 极低 |
| `compression` | 响应体压缩 | ✅ 建议开启 | 低（CPU 换带宽） |
| `morgan` | 请求日志 | ⚠️ 建议开启 | 低 |

### 加载顺序建议

```
helmet → cors → compression → morgan → body-parser → routes → error-handler
```

> 安全相关中间件（helmet、cors）应尽早加载，确保所有响应都经过处理。

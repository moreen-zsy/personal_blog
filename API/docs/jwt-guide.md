# JWT 认证指南

## 1. JWT 是什么

JWT（JSON Web Token）是一种开放标准（RFC 7519），用于在各方之间安全地传输信息。

> request for comments 互联网技术标准文档

### 核心特点

- **自包含**：令牌中包含所有必要信息，无需查询数据库
- **紧凑**：体积小，便于传输（URL、POST 参数、HTTP Header）
- **可验证**：通过签名验证令牌的真实性和完整性

---

## 2. JWT 的结构

JWT 由三部分组成，用 `.` 分隔：

```
xxxxx.yyyyy.zzzzz
  ↑      ↑      ↑
Header Payload Signature
```

### 2.1 Header（头部）

```json
{
  "alg": "HS256", // 签名算法
  "typ": "JWT" // 令牌类型
}
```

Base64Url 编码后：

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9
```

### 2.2 Payload（载荷）

存放声明（claims），即要传输的数据：

```json
{
  "id": 52134,
  "username": "moreen",
  "role": "管理员",
  "iat": 1716739200, // 签发时间
  "exp": 1717344000 // 过期时间
}
```

**标准声明**：

| 字段  | 含义                        |
| ----- | --------------------------- |
| `iss` | 签发者（Issuer）            |
| `sub` | 主题（Subject）             |
| `aud` | 受众（Audience）            |
| `exp` | 过期时间（Expiration Time） |
| `nbf` | 生效时间（Not Before）      |
| `iat` | 签发时间（Issued At）       |
| `jti` | 唯一标识（JWT ID）          |

### 2.3 Signature（签名）

防止数据篡改，确保令牌真实性：

```
HMACSHA256(
  base64UrlEncode(header) + "." + base64UrlEncode(payload),
  secret
)
```

---

## 3. JWT 工作流程

```
┌─────────┐                    ┌─────────┐                    ┌─────────┐
│  客户端  │ ──① 登录请求 ─────→ │  服务端  │ ──② 验证账号密码 ──→ │  数据库  │
│ (浏览器) │  {username, pwd}   │ (Express)│                    │ (MySQL) │
└─────────┘                    └─────────┘                    └─────────┘
     ↑                              │
     │                              │ ③ 生成 JWT
     │                              │   jwt.sign({id, role}, secret, {expiresIn})
     │                              │
     │←────────④ 返回 Token ───────┘
     │        {token: "xxx.yyy.zzz"}
     │
     │ ⑤ 后续请求携带 Token
     │   Authorization: Bearer xxx.yyy.zzz
     │
     │────────⑥ 请求 API ─────────→
     │                              │ ⑦ 验证 JWT
     │                              │   jwt.verify(token, secret)
     │                              │
     │←────────⑧ 返回数据 ─────────┘
```

---

## 4. 代码示例

### 4.1 生成 Token（登录）

```typescript
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET!; // 密钥，生产环境务必复杂
const JWT_EXPIRES_IN = "7d"; // 有效期

// 用户登录成功后
const token = jwt.sign(
  {
    id: user.id, // 用户ID
    username: user.username,
    role: user.role, // 0-管理员, 1-普通用户
  },
  JWT_SECRET,
  {
    expiresIn: JWT_EXPIRES_IN, // 7天后过期
  }
);

// 返回给客户端
res.json({
  code: 0,
  message: "登录成功",
  data: {
    token,
    user: {
      id: user.id,
      username: user.username,
      nickname: user.nickname,
    },
  },
});
```

### 4.2 验证 Token（中间件）

```typescript
import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

// 扩展 Express 类型，添加 user 属性
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        username: string;
        role: number;
      };
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET!;

// 认证中间件
export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // 从请求头获取 Token
  const authHeader = req.headers.authorization;

  // 格式检查：必须是 "Bearer xxx"
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ code: 401, message: "请先登录" });
    return;
  }

  // 去掉 "Bearer " 前缀
  const token = authHeader.substring(7);

  try {
    // 验证并解码
    const decoded = jwt.verify(token, JWT_SECRET) as any;

    // 将用户信息挂载到请求对象
    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role,
    };

    next(); // 继续执行后续中间件/路由
  } catch (error) {
    // 验证失败：token 过期或无效
    res.status(401).json({ code: 401, message: "登录已过期" });
  }
};
```

### 4.3 角色权限中间件

```typescript
// 仅管理员可访问
export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (req.user?.role !== 0) {
    res.status(403).json({ code: 403, message: "需要管理员权限" });
    return;
  }
  next();
};

// 指定角色可访问
export const requireRole = (...roles: number[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ code: 403, message: "权限不足" });
      return;
    }
    next();
  };
};
```

### 4.4 路由中使用

```typescript
import { Router } from "express";
import {
  authenticate,
  requireAdmin,
  requireRole,
} from "../middlewares/auth.js";

const router = Router();

// 公开接口 - 无需认证
router.get("/articles", articleController.list);
router.get("/articles/:id", articleController.detail);

// 需要登录（任意角色）
router.post("/articles", authenticate, articleController.create);
router.put("/articles/:id", authenticate, articleController.update);

// 仅管理员
router.delete(
  "/articles/:id",
  authenticate,
  requireAdmin,
  articleController.delete
);

// 管理员或普通用户
router.post(
  "/comments",
  authenticate,
  requireRole(0, 1),
  commentController.create
);

export default router;
```

### 4.5 Controller 中获取当前用户

```typescript
export const articleController = {
  create: async (req: Request, res: Response) => {
    // req.user 由 authenticate 中间件注入
    const authorId = req.user!.id;

    const article = await articleService.create({
      ...req.body,
      authorId, // 自动关联当前用户
    });

    res.json({ code: 0, data: article });
  },
};
```

---

## 5. 客户端使用

### 5.1 存储 Token

```javascript
// 登录成功后
localStorage.setItem("token", response.data.token);

// 或使用 httpOnly Cookie（更安全，防止 XSS）
// 由服务端设置：res.cookie("token", token, { httpOnly: true })
```

### 5.2 发送请求时携带 Token

```javascript
// Axios 全局配置
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 或使用 Fetch
fetch("/api/articles", {
  headers: {
    Authorization: "Bearer " + localStorage.getItem("token"),
  },
});
```

### 5.3 Token 过期处理

```javascript
// Axios 响应拦截器
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token 过期，清除并跳转登录
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);
```

---

## 6. 安全注意事项

| 风险           | 防护措施                                     |
| -------------- | -------------------------------------------- |
| **密钥泄露**   | 使用复杂随机字符串，定期更换                 |
| **Token 被盗** | 设置合理过期时间（1-7天），支持刷新令牌      |
| **XSS 攻击**   | 使用 httpOnly Cookie 存储，避免 localStorage |
| **CSRF 攻击**  | 配合 SameSite Cookie 或 CSRF Token           |
| **敏感信息**   | Payload 可解码，不要存放密码等敏感数据       |

---

## 7. 与 Session 对比

| 特性       | JWT                | Session                |
| ---------- | ------------------ | ---------------------- |
| 存储位置   | 客户端（浏览器）   | 服务端（Redis/数据库） |
| 服务器压力 | 无状态，低压力     | 有状态，需维护会话     |
| 扩展性     | 天然支持分布式     | 需共享 Session 存储    |
| 安全性     | Token 泄露即被盗   | 服务端可控，可强制下线 |
| 适用场景   | 微服务、移动端 API | 传统 Web 应用          |

---

## 8. 完整测试代码

```typescript
import jwt from "jsonwebtoken";

const SECRET = "your-secret-key";

// 1. 生成 Token
const token = jwt.sign({ id: 1, username: "admin", role: 0 }, SECRET, {
  expiresIn: "1h",
});
console.log("Token:", token);

// 2. 解码（不验证，仅查看内容）
const decoded = jwt.decode(token);
console.log("Decoded:", decoded);

// 3. 验证
const verified = jwt.verify(token, SECRET);
console.log("Verified:", verified);

// 4. 过期后验证会抛出错误
try {
  const expiredToken = "xxx"; // 过期或伪造的 token
  jwt.verify(expiredToken, SECRET);
} catch (err) {
  console.log("验证失败:", err.message);
}
```

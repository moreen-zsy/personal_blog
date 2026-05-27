# Express + TypeScript 导入与类型指南

## 导出方式

`@types/express` 使用 CommonJS 风格的 `export =` 语法：

```ts
// node_modules/@types/express/index.d.ts
declare function e(): core.Express;

declare namespace e {
  // ... 各种属性和类型
}

export = e;
```

`e` 既是**可调用函数**（创建 Express 应用），又是**命名空间**（包含类型和静态属性）。

## ESM 下的正确导入方式

需要在 `tsconfig.json` 中配置：

```json
{
  "compilerOptions": {
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true
  }
}
```

### 推荐写法

```ts
// 默认导入 — express 就是 e 函数本身
import express from "express";

const app = express();           // 调用 e()，创建应用实例
app.use(express.json());         // 使用 e.json 中间件
app.use(express.static("public")); // 使用 e.static 中间件
```

### 其他可用写法

```ts
// 命名空间导入（不推荐用于调用，因为 export = 的兼容性问题）
import * as express from "express";

// 错误：此表达式不可调用。类型 "typeof e" 没有调用签名。
// const app = express();  // ❌ 报错

// 正确：使用默认导入
import express from "express";
const app = express();  // ✅ 正确
```

## 可用的运行时值

| 名称 | 类型 | 说明 |
|------|------|------|
| `express()` | `core.Express` | 创建应用实例 |
| `express.json()` | `typeof bodyParser.json` | JSON 解析中间件 |
| `express.raw()` | `typeof bodyParser.raw` | Buffer 解析中间件 |
| `express.text()` | `typeof bodyParser.text` | 文本解析中间件 |
| `express.static()` | `serveStatic.RequestHandlerConstructor` | 静态文件中间件 |
| `express.urlencoded()` | `typeof bodyParser.urlencoded` | URL 编码解析中间件 |
| `express.Router()` | `core.Router` | 创建路由实例 |

## 常用的类型

```ts
import express, {
  Express,           // 应用实例类型
  Application,       // 应用类型（同 Express）
  Request,           // 请求对象类型
  Response,          // 响应对象类型
  NextFunction,      // 下一个中间件函数类型
  RequestHandler,    // 请求处理函数类型
  ErrorRequestHandler, // 错误处理函数类型
  Router,            // 路由类型
  Handler,           // 处理器类型
  CookieOptions,     // Cookie 选项
} from "express";
```

## 完整示例

```ts
import express, {
  Express,
  Request,
  Response,
  NextFunction,
  Router,
  ErrorRequestHandler,
} from "express";

const app: Express = express();
const router: Router = express.Router();

// 中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 路由
app.get("/", (req: Request, res: Response) => {
  res.json({ message: "Hello" });
});

// 错误处理
const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  res.status(500).json({ error: err.message });
};
app.use(errorHandler);

app.listen(3000);
```

## 常见错误

### 错误 1：使用 import * as 调用函数

```ts
import * as express from "express";
const app = express();  // ❌ 错误：此表达式不可调用
```

**原因**：`export = e` 导出的可调用对象，在 `import * as` 导入后变成不可调用的模块命名空间对象。

**解决**：使用默认导入 `import express from "express"`。

### 错误 2：缺少 allowSyntheticDefaultImports

```ts
import express from "express";  // ❌ 错误：模块没有默认导出
```

**原因**：`@types/express` 使用 `export =` 而非 `export default`，需要启用 `allowSyntheticDefaultImports`。

**解决**：在 `tsconfig.json` 中添加 `"allowSyntheticDefaultImports": true`。

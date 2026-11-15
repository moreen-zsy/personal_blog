import type { INestApplication } from "@nestjs/common";
import type { Provider } from "@nestjs/common";
import { APP_INTERCEPTOR } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { SwaggerModule } from "@nestjs/swagger";
import compression from "compression";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { AppCacheInterceptor } from "./common/app-cache.interceptor.js";
import { ClearCacheInterceptor } from "./common/clear-cache.interceptor.js";
import { HttpExceptionFilter } from "./common/http-exception.filter.js";
import { ResponseInterceptor } from "./common/response.interceptor.js";
import { createSwaggerDocument } from "./swagger.js";

/**
 * 全局拦截器注册（依赖注入）
 *
 * 通过 APP_INTERCEPTOR 而不是 useGlobalInterceptors 注册，保证拦截器由容器实例化、
 * 能注入 CacheModule / RedisCacheStore / Reflector 等依赖。
 *
 * 顺序即执行顺序：缓存最外层（缓存最终响应包），随后清理缓存、最后响应包装。
 */
export const globalInterceptors: Provider[] = [
  { provide: APP_INTERCEPTOR, useClass: AppCacheInterceptor },
  { provide: APP_INTERCEPTOR, useClass: ClearCacheInterceptor },
  { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
];

/**
 * 应用装配（main.ts 与 e2e 测试共用，保证测试覆盖真实装配）
 *
 * 对齐旧版 API/src/app.ts 的横切行为：
 *   - helmet / compression / morgan
 *   - 全局缓存策略（API no-cache；/uploads 缓存 1 小时）
 *   - 静态资源 /uploads
 *   - 统一响应包、异常处理、Swagger 文档
 *
 * 登录/角色守卫与全局拦截器通过 AppModule 的 APP_GUARD / APP_INTERCEPTOR 注册（需要依赖注入）。
 */
export function configureApp(app: INestApplication): void {
  // 安全 / 压缩 / 日志
  app.use(helmet());
  app.use(compression());
  app.use(morgan("dev"));

  // 全局缓存策略中间件
  //  - API 接口：默认 no-cache（每次都要向服务器验证，避免缓存过期导致数据不更新）
  //  - 静态资源(/uploads)：允许浏览器缓存 1 小时
  app.use(
    (
      req: { path: string },
      res: {
        set: (field: string, value: string) => void;
      },
      next: () => void
    ) => {
      if (req.path.startsWith("/uploads")) {
        res.set("Cache-Control", "public, max-age=3600");
        res.set("Expires", new Date(Date.now() + 3600_000).toUTCString());
      } else if (req.path.startsWith("/api") || req.path.startsWith("/trpc")) {
        res.set("Cache-Control", "no-cache");
      }
      next();
    }
  );

  // 静态资源（上传目录）
  (app as NestExpressApplication).useStaticAssets(path.join(__dirname, "..", "uploads"), { prefix: "/uploads/" });

  // REST 路由统一挂载在 /api 之下（与旧版 app.use("/api", routes) 一致）
  app.setGlobalPrefix("api");

  // 统一异常处理（{code,message,errorCode?} 契约）
  app.useGlobalFilters(new HttpExceptionFilter());

  // Swagger 文档（/api-docs）；放在装配里，e2e 与 main.ts 覆盖同一套配置
  configureSwagger(app);
}

/**
 * Swagger 文档（/api-docs）
 *
 * main.ts 与 e2e 测试共用；document 由控制器上的 @ApiOperation / @ApiQuery /
 * @ApiBody 等注解生成，DTO 由 zod schema 经 toSwaggerSchema 推导。
 */
export function configureSwagger(app: INestApplication): void {
  SwaggerModule.setup("api-docs", app, createSwaggerDocument(app), {
    swaggerOptions: { persistAuthorization: true },
  });
}

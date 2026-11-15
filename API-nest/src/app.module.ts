import "./env.js";
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtAuthGuard, RolesGuard } from "./common/guards.js";
import { RedisModule } from "./common/redis.module.js";
import { RedisCacheModule } from "./common/redis-cache.module.js";
import { ArticleModule } from "./modules/article/article.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { CategoryModule } from "./modules/category/category.module.js";
import { CommentModule } from "./modules/comment/comment.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { LinkModule } from "./modules/link/link.module.js";
import { MailModule } from "./modules/mail/mail.module.js";
import { SearchModule } from "./modules/search/search.module.js";
import { SiteConfigModule } from "./modules/site-config/site-config.module.js";
import { TagModule } from "./modules/tag/tag.module.js";
import { UploadModule } from "./modules/upload/upload.module.js";
import { UserModule } from "./modules/user/user.module.js";
import { globalInterceptors } from "./app.setup.js";

/**
 * 根模块
 *
 * 基础设施通过 APP_GUARD / APP_INTERCEPTOR 注册为容器内 provider，
 * 保证守卫与拦截器能注入 Reflector、CacheModule、RedisClient 等依赖。
 */
@Module({
  imports: [
    RedisModule,
    RedisCacheModule,
    HealthModule,
    AuthModule,
    UserModule,
    ArticleModule,
    CategoryModule,
    TagModule,
    CommentModule,
    LinkModule,
    SiteConfigModule,
    UploadModule,
    SearchModule,
    MailModule,
  ],
  providers: [
    // 登录守卫先于角色守卫（与旧版中间件顺序一致）
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    ...globalInterceptors,
  ],
})
export class AppModule {}

import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from "@nestjs/swagger";

/**
 * Swagger 文档构建
 *
 * 文档内容来自控制器上的 @ApiTags / @ApiOperation / @ApiQuery / @ApiBody，
 * 请求体与查询参数的 JSON Schema 由 zod schema 推导（见 common/swagger/schema.ts），
 * 与运行时校验保持同一真源。
 */
export const SWAGGER_PATH = "api-docs";

/** 统一响应包的安全模式名称，控制器用 @ApiOkResponse({ type: EnvelopeOf(Data) }) 引用 */
export const SECURITY_SCHEME = "bearer";

export function createSwaggerDocument(app: INestApplication): OpenAPIObject {
    const config = new DocumentBuilder()
        .setTitle("个人博客 API（NestJS）")
        .setDescription(
            [
                "由 Express 版 API/ 重构而来，响应契约保持兼容。",
                "",
                "统一响应包：`{ code, message, data?, pagination? }`；",
                "错误响应：`{ code, message, errors?, errorCode? }`；",
                "tRPC 接口位于 `/trpc/*`，不在本文档范围内。",
            ].join("\n")
        )
        .setVersion("1.0")
        .addBearerAuth(
            {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description: "登录接口返回的 token，格式：`Bearer <token>`",
            },
            SECURITY_SCHEME
        )
        .addTag("认证", "登录、注册、验证码、当前用户")
        .addTag("文章", "文章 CRUD、归档、统计、点赞")
        .addTag("分类", "分类树与 CRUD")
        .addTag("标签", "标签云与 CRUD")
        .addTag("评论", "评论发表、审核、统计")
        .addTag("友链", "友链 CRUD 与状态")
        .addTag("站点配置", "站点信息与配置项")
        .addTag("上传", "上传记录管理")
        .addTag("搜索", "Meilisearch 全文搜索")
        .addTag("邮件", "批量发送邮件")
        .addTag("用户", "用户管理与个人资料")
        .addTag("健康检查", "Redis / MySQL 探活")
        .build();

    return SwaggerModule.createDocument(app, config, {
        operationIdFactory: (controllerKey, methodKey) =>
            `${controllerKey}_${methodKey}`,
    });
}

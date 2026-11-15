import { Body, Controller, Get, Param, Post, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiTags } from "@nestjs/swagger";
import {
  batchUpdateConfigSchema,
  configKeyParamSchema,
  updateConfigSchema,
  upsertConfigSchema,
} from "@blog/shared/schema/siteConfig";
import { Public } from "../../common/decorators.js";
import { ok } from "../../common/response.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import { ApiErrorResponses, ApiWrappedResponse, toSwaggerSchema } from "../../common/swagger.js";
import { SiteConfigService } from "./site-config.service.js";

const raw = { transform: false } as const;

const ConfigItemSchema = {
  type: "object",
  properties: {
    configKey: { type: "string", example: "site_name" },
    configValue: { type: "string", example: "我的博客" },
    description: { type: "string", nullable: true },
  },
  required: ["configKey", "configValue"],
};

@ApiTags("站点配置")
@Controller("configs")
export class SiteConfigController {
  constructor(private readonly siteConfigService: SiteConfigService) {}

  @Public()
  @Get("site-info")
  @ApiOperation({ summary: "站点信息", description: "公开接口，首页/SEO 使用。" })
  @ApiWrappedResponse("站点信息", {
    type: "object",
    properties: {
      siteName: { type: "string", example: "我的博客" },
      siteDescription: { type: "string" },
      siteKeywords: { type: "string" },
      logo: { type: "string", nullable: true },
      favicon: { type: "string", nullable: true },
      icp: { type: "string", nullable: true },
      copyright: { type: "string", nullable: true },
    },
  })
  async siteInfo() {
    return ok(await this.siteConfigService.getSiteInfo());
  }

  @Public()
  @Get("page-size")
  @ApiOperation({ summary: "分页大小配置", description: "公开接口。" })
  @ApiWrappedResponse("分页大小", {
    type: "object",
    properties: {
      articlePageSize: { type: "integer", example: 10 },
      commentPageSize: { type: "integer", example: 20 },
    },
  })
  async pageSize() {
    return ok(await this.siteConfigService.getPageSize());
  }

  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: "全部配置", description: "需要登录。" })
  @ApiWrappedResponse("配置列表", { type: "array", items: ConfigItemSchema })
  @ApiErrorResponses(401)
  async all() {
    return ok(await this.siteConfigService.getAll());
  }

  @ApiBearerAuth()
  @Get(":key")
  @ApiOperation({ summary: "按 key 获取配置" })
  @ApiParam({
    name: "key",
    schema: { type: "string", example: "site_name" },
    description: "配置 key（字母、数字、下划线）",
  })
  @ApiWrappedResponse("配置项", ConfigItemSchema)
  @ApiErrorResponses(400, 401, 404)
  async byKey(@Param(new ZodValidationPipe(configKeyParamSchema, raw)) params: { key: string }) {
    return ok(await this.siteConfigService.getByKey(params.key));
  }

  @ApiBearerAuth()
  @Put(":key")
  @ApiOperation({ summary: "更新配置" })
  @ApiParam({
    name: "key",
    schema: { type: "string", example: "site_name" },
    description: "配置 key（字母、数字、下划线）",
  })
  @ApiBody({ schema: toSwaggerSchema(updateConfigSchema) })
  @ApiWrappedResponse("更新成功", { type: "object", nullable: true })
  @ApiErrorResponses(400, 401, 404)
  async update(
    @Param(new ZodValidationPipe(configKeyParamSchema, raw)) params: { key: string },
    @Body(new ZodValidationPipe(updateConfigSchema)) body: Parameters<SiteConfigService["update"]>[1]
  ) {
    await this.siteConfigService.update(params.key, body);
    return ok(null, "更新成功");
  }

  @ApiBearerAuth()
  @Put(":key/upsert")
  @ApiOperation({ summary: "新增或更新配置" })
  @ApiParam({
    name: "key",
    schema: { type: "string", example: "site_name" },
    description: "配置 key（字母、数字、下划线）",
  })
  @ApiBody({ schema: toSwaggerSchema(upsertConfigSchema) })
  @ApiWrappedResponse("配置项", ConfigItemSchema)
  @ApiErrorResponses(400, 401)
  async upsert(
    @Param(new ZodValidationPipe(configKeyParamSchema, raw)) params: { key: string },
    @Body(new ZodValidationPipe(upsertConfigSchema)) body: { value: string; description?: string }
  ) {
    const config = await this.siteConfigService.upsert(params.key, body.value, body.description);
    return ok(config, "保存成功");
  }

  @ApiBearerAuth()
  @Post("batch")
  @ApiOperation({
    summary: "批量更新配置",
    description: 'body 直接为 key-value 映射，例如 `{ "site_name": "我的博客" }`。',
  })
  @ApiBody({ schema: toSwaggerSchema(batchUpdateConfigSchema) })
  @ApiWrappedResponse("批量更新成功", { type: "object", nullable: true })
  @ApiErrorResponses(400, 401)
  async batchUpdate(
    @Body(new ZodValidationPipe(batchUpdateConfigSchema)) body: Parameters<SiteConfigService["batchUpdate"]>[0]
  ) {
    await this.siteConfigService.batchUpdate(body);
    return ok(null, "批量更新成功");
  }
}

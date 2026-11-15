import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import {
  createLinkSchema,
  linkIdParamSchema,
  updateLinkSchema,
  updateLinkStatusSchema,
} from "@blog/shared/schema/link";
import { Public } from "../../common/decorators.js";
import { created, ok } from "../../common/response.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import { ApiErrorResponses, ApiIdParam, ApiWrappedResponse, toSwaggerSchema } from "../../common/swagger.js";
import { LinkService } from "./link.service.js";

const raw = { transform: false } as const;

const LinkSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    name: { type: "string", example: "NestJS 中文文档" },
    url: { type: "string", format: "uri", example: "https://docs.nestjs.cn" },
    logo: { type: "string", nullable: true },
    description: { type: "string", nullable: true },
    sortOrder: { type: "integer", example: 0 },
    status: { type: "integer", example: 1, description: "0 隐藏 / 1 启用" },
  },
  required: ["id", "name", "url"],
};

@ApiTags("友链")
@Controller("links")
export class LinkController {
  constructor(private readonly linkService: LinkService) {}

  @Public()
  @Get("enabled")
  @ApiOperation({ summary: "已启用的友链", description: "公开接口。" })
  @ApiWrappedResponse("友链列表", { type: "array", items: LinkSchema })
  async enabled() {
    return ok(await this.linkService.getEnabled());
  }

  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: "友链列表（后台）", description: "需要登录。" })
  @ApiQuery({ name: "status", required: false, schema: { type: "integer", enum: [0, 1] } })
  @ApiQuery({ name: "keyword", required: false, schema: { type: "string" } })
  @ApiWrappedResponse("友链列表", { type: "array", items: LinkSchema })
  @ApiErrorResponses(401)
  async list(@Query() query: Record<string, unknown>) {
    return ok(await this.linkService.getList(query));
  }

  @ApiBearerAuth()
  @Get(":id")
  @ApiOperation({ summary: "友链详情" })
  @ApiIdParam()
  @ApiWrappedResponse("友链详情", LinkSchema)
  @ApiErrorResponses(400, 401, 404)
  async detail(@Param(new ZodValidationPipe(linkIdParamSchema, raw)) params: { id: string }) {
    return ok(await this.linkService.getById(BigInt(params.id)));
  }

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: "创建友链" })
  @ApiBody({ schema: toSwaggerSchema(createLinkSchema) })
  @ApiWrappedResponse("创建的友链", LinkSchema, 201)
  @ApiErrorResponses(400, 401)
  async create(@Body(new ZodValidationPipe(createLinkSchema)) body: Parameters<LinkService["create"]>[0]) {
    return created(await this.linkService.create(body), "创建成功");
  }

  @ApiBearerAuth()
  @Put(":id")
  @ApiOperation({ summary: "更新友链" })
  @ApiIdParam()
  @ApiBody({ schema: toSwaggerSchema(updateLinkSchema) })
  @ApiWrappedResponse("更新后的友链", LinkSchema)
  @ApiErrorResponses(400, 401, 404)
  async update(
    @Param(new ZodValidationPipe(linkIdParamSchema, raw)) params: { id: string },
    @Body(new ZodValidationPipe(updateLinkSchema)) body: Parameters<LinkService["update"]>[1]
  ) {
    return ok(await this.linkService.update(BigInt(params.id), body), "更新成功");
  }

  @ApiBearerAuth()
  @Put(":id/status")
  @ApiOperation({ summary: "更新友链状态" })
  @ApiIdParam()
  @ApiBody({ schema: toSwaggerSchema(updateLinkStatusSchema) })
  @ApiWrappedResponse("状态更新成功", { type: "object", nullable: true })
  @ApiErrorResponses(400, 401, 404)
  async updateStatus(
    @Param(new ZodValidationPipe(linkIdParamSchema, raw)) params: { id: string },
    @Body(new ZodValidationPipe(updateLinkStatusSchema)) body: { status: number }
  ) {
    await this.linkService.updateStatus(BigInt(params.id), Number(body.status));
    return ok(null, "状态更新成功");
  }

  @ApiBearerAuth()
  @Delete(":id")
  @ApiOperation({ summary: "删除友链" })
  @ApiIdParam()
  @ApiWrappedResponse("删除结果", { type: "object", nullable: true })
  @ApiErrorResponses(401, 404)
  async remove(@Param(new ZodValidationPipe(linkIdParamSchema, raw)) params: { id: string }) {
    await this.linkService.delete(BigInt(params.id));
    return ok(null, "删除成功");
  }
}

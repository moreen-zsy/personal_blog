import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { createTagSchema, tagIdParamSchema, tagSlugParamSchema, updateTagSchema } from "@blog/shared/schema/tag";
import { Public } from "../../common/decorators.js";
import { created, ok, page } from "../../common/response.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import {
  ApiErrorResponses,
  ApiIdParam,
  ApiPaginationResponse,
  ApiSlugParam,
  ApiWrappedResponse,
  toSwaggerSchema,
} from "../../common/swagger.js";
import { TagService } from "./tag.service.js";

const raw = { transform: false } as const;

const TagSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    name: { type: "string", example: "TypeScript" },
    slug: { type: "string", example: "typescript" },
    color: { type: "string", example: "#3178c6", nullable: true },
  },
  required: ["id", "name", "slug"],
};

@ApiTags("标签")
@Controller("tags")
export class TagController {
  constructor(private readonly tagService: TagService) {}

  @Public()
  @Get("cloud")
  @ApiOperation({ summary: "标签云", description: "公开接口，返回标签及其文章数量。" })
  @ApiWrappedResponse("标签云", {
    type: "array",
    items: { ...TagSchema, properties: { ...TagSchema.properties, count: { type: "integer", example: 8 } } },
  })
  async cloud() {
    return ok(await this.tagService.getCloud());
  }

  @Public()
  @Get("slug/:slug")
  @ApiOperation({ summary: "通过 slug 获取标签详情", description: "公开接口。" })
  @ApiSlugParam()
  @ApiWrappedResponse("标签详情", TagSchema)
  @ApiErrorResponses(404)
  async detailBySlug(@Param(new ZodValidationPipe(tagSlugParamSchema, raw)) params: { slug: string }) {
    return ok(await this.tagService.getBySlug(params.slug));
  }

  @Public()
  @Get(":id")
  @ApiOperation({ summary: "标签详情", description: "公开接口。" })
  @ApiIdParam()
  @ApiWrappedResponse("标签详情", TagSchema)
  @ApiErrorResponses(400, 404)
  async detail(@Param(new ZodValidationPipe(tagIdParamSchema, raw)) params: { id: string }) {
    return ok(await this.tagService.getById(BigInt(params.id)));
  }

  @ApiBearerAuth()
  @Get()
  @ApiOperation({
    summary: "标签列表（后台）",
    description: "需要登录。该接口与旧版一致，不做参数 schema 校验。",
  })
  @ApiQuery({ name: "page", required: false, schema: { type: "integer", default: 1, minimum: 1 } })
  @ApiQuery({
    name: "pageSize",
    required: false,
    schema: { type: "integer", default: 50, minimum: 1, maximum: 100 },
  })
  @ApiQuery({ name: "keyword", required: false, schema: { type: "string" } })
  @ApiPaginationResponse("标签列表", TagSchema)
  @ApiErrorResponses(401)
  async list(@Query() query: Record<string, unknown>) {
    const { page: pageNum = 1, pageSize = 50, ...rest } = query;
    const result = await this.tagService.getList(rest, Number(pageNum), Number(pageSize));
    return page(result.rows, Number(pageNum), Number(pageSize), result.count);
  }

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: "创建标签" })
  @ApiBody({ schema: toSwaggerSchema(createTagSchema) })
  @ApiWrappedResponse("创建的标签", TagSchema, 201)
  @ApiErrorResponses(400, 401)
  async create(@Body(new ZodValidationPipe(createTagSchema)) body: Parameters<TagService["create"]>[0]) {
    return created(await this.tagService.create(body), "创建成功");
  }

  @ApiBearerAuth()
  @Put(":id")
  @ApiOperation({ summary: "更新标签" })
  @ApiIdParam()
  @ApiBody({ schema: toSwaggerSchema(updateTagSchema) })
  @ApiWrappedResponse("更新后的标签", TagSchema)
  @ApiErrorResponses(400, 401, 404)
  async update(
    @Param(new ZodValidationPipe(tagIdParamSchema, raw)) params: { id: string },
    @Body(new ZodValidationPipe(updateTagSchema)) body: Parameters<TagService["update"]>[1]
  ) {
    return ok(await this.tagService.update(BigInt(params.id), body), "更新成功");
  }

  @ApiBearerAuth()
  @Delete(":id")
  @ApiOperation({ summary: "删除标签" })
  @ApiIdParam()
  @ApiWrappedResponse("删除结果", { type: "object", nullable: true })
  @ApiErrorResponses(401, 404)
  async remove(@Param(new ZodValidationPipe(tagIdParamSchema, raw)) params: { id: string }) {
    await this.tagService.delete(BigInt(params.id));
    return ok(null, "删除成功");
  }
}

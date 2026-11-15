import { Body, Controller, Delete, Get, Param, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { uploadBatchDeleteSchema, uploadIdParamSchema, uploadQuerySchema } from "@blog/shared/schema/upload";
import { created, ok, page } from "../../common/response.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import {
  ApiErrorResponses,

  fieldOf,
  ApiIdParam,
  ApiPaginationResponse,
  ApiWrappedResponse,
  toSwaggerSchema,
} from "../../common/swagger.js";
import { UploadService } from "./upload.service.js";

const raw = { transform: false } as const;

const UploadQuery = toSwaggerSchema(uploadQuerySchema, {
  page: "页码（从 1 开始）",
  pageSize: "每页数量（1-100）",
});

const UploadSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    url: { type: "string", example: "/uploads/2026/11/cover.png" },
    originalName: { type: "string", example: "cover.png" },
    fileName: { type: "string", example: "cover-1712345678.png" },
    mimeType: { type: "string", example: "image/png" },
    size: { type: "integer", example: 20480 },
    userId: { type: "integer", nullable: true },
    createdAt: { type: "string", format: "date-time" },
  },
  required: ["id", "url"],
};

@ApiTags("上传")
@ApiBearerAuth()
@Controller("uploads")
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Get()
  @ApiOperation({ summary: "上传记录列表" })
  @ApiQuery({ name: "page", required: false, schema: fieldOf(UploadQuery, "page") })
  @ApiQuery({ name: "pageSize", required: false, schema: fieldOf(UploadQuery, "pageSize") })
  @ApiPaginationResponse("上传记录", UploadSchema)
  @ApiErrorResponses(400, 401)
  async list(@Query(new ZodValidationPipe(uploadQuerySchema, raw)) query: Record<string, unknown>) {
    const { page: pageNum = 1, pageSize = 20, ...rest } = query;
    const result = await this.uploadService.getList(rest, Number(pageNum), Number(pageSize));
    return page(result.rows, Number(pageNum), Number(pageSize), result.count);
  }

  @Get(":id")
  @ApiOperation({ summary: "上传记录详情" })
  @ApiIdParam("id", "上传记录 ID")
  @ApiWrappedResponse("上传记录", UploadSchema)
  @ApiErrorResponses(400, 401, 404)
  async detail(@Param(new ZodValidationPipe(uploadIdParamSchema, raw)) params: { id: string }) {
    return ok(await this.uploadService.getById(BigInt(params.id)));
  }

  @Post()
  @ApiOperation({
    summary: "创建上传记录",
    description: "文件由静态资源目录 `/uploads` 承载；该接口与旧版一致，不做 schema 校验。",
  })
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        url: { type: "string", example: "/uploads/2026/11/cover.png" },
        originalName: { type: "string", example: "cover.png" },
        fileName: { type: "string", example: "cover-1712345678.png" },
        mimeType: { type: "string", example: "image/png" },
        size: { type: "integer", example: 20480 },
      },
      required: ["url"],
    },
  })
  @ApiWrappedResponse("上传记录", UploadSchema, 201)
  @ApiErrorResponses(401)
  async create(@Body() body: Parameters<UploadService["create"]>[0]) {
    return created(await this.uploadService.create(body), "上传成功");
  }

  @Post("batch-delete")
  @ApiOperation({ summary: "批量删除上传记录" })
  @ApiBody({ schema: toSwaggerSchema(uploadBatchDeleteSchema) })
  @ApiWrappedResponse("批量删除成功", { type: "object", nullable: true })
  @ApiErrorResponses(400, 401)
  async removeBatch(@Body(new ZodValidationPipe(uploadBatchDeleteSchema)) body: { ids: (number | bigint)[] }) {
    await this.uploadService.deleteBatch(body.ids);
    return ok(null, "批量删除成功");
  }

  @Delete(":id")
  @ApiOperation({ summary: "删除上传记录" })
  @ApiIdParam("id", "上传记录 ID")
  @ApiWrappedResponse("删除结果", { type: "object", nullable: true })
  @ApiErrorResponses(401, 404)
  async remove(@Param(new ZodValidationPipe(uploadIdParamSchema, raw)) params: { id: string }) {
    await this.uploadService.delete(BigInt(params.id));
    return ok(null, "删除成功");
  }
}

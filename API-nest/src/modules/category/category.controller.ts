import { Body, Controller, Delete, Get, Param, Post, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  categoryIdParamSchema,
  categorySlugParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from "@blog/shared/schema/category";
import { Public } from "../../common/decorators.js";
import { created, ok } from "../../common/response.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import {
  ApiErrorResponses,
  ApiIdParam,
  ApiSlugParam,
  ApiWrappedResponse,
  toSwaggerSchema,
} from "../../common/swagger.js";
import { CategoryService } from "./category.service.js";

const raw = { transform: false } as const;

const CategorySchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    name: { type: "string", example: "后端" },
    slug: { type: "string", example: "backend" },
    description: { type: "string", nullable: true },
    icon: { type: "string", nullable: true },
    parentId: { type: "integer", nullable: true },
    sortOrder: { type: "integer", example: 0 },
    articleCount: { type: "integer", example: 12 },
  },
  required: ["id", "name", "slug"],
};

const CategoryTreeSchema = {
  type: "array",
  items: {
    ...CategorySchema,
    properties: {
      ...CategorySchema.properties,
      children: { type: "array", items: CategorySchema },
    },
  },
};

@ApiTags("分类")
@Controller("categories")
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Public()
  @Get("tree")
  @ApiOperation({ summary: "分类树", description: "公开接口，按父子层级返回。" })
  @ApiWrappedResponse("分类树", CategoryTreeSchema)
  async tree() {
    return ok(await this.categoryService.getTree());
  }

  @Public()
  @Get("with-count")
  @ApiOperation({ summary: "分类列表（含文章数）", description: "公开接口。" })
  @ApiWrappedResponse("分类列表", { type: "array", items: CategorySchema })
  async withArticleCount() {
    return ok(await this.categoryService.getWithArticleCount());
  }

  @Public()
  @Get("slug/:slug")
  @ApiOperation({ summary: "通过 slug 获取分类详情", description: "公开接口。" })
  @ApiSlugParam()
  @ApiWrappedResponse("分类详情", CategorySchema)
  @ApiErrorResponses(404)
  async detailBySlug(@Param(new ZodValidationPipe(categorySlugParamSchema, raw)) params: { slug: string }) {
    return ok(await this.categoryService.getBySlug(params.slug));
  }

  @Public()
  @Get(":id")
  @ApiOperation({ summary: "分类详情", description: "公开接口。" })
  @ApiIdParam()
  @ApiWrappedResponse("分类详情", CategorySchema)
  @ApiErrorResponses(400, 404)
  async detail(@Param(new ZodValidationPipe(categoryIdParamSchema, raw)) params: { id: string }) {
    return ok(await this.categoryService.getById(BigInt(params.id)));
  }

  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: "分类列表（后台）", description: "需要登录。" })
  @ApiWrappedResponse("分类列表", { type: "array", items: CategorySchema })
  @ApiErrorResponses(401)
  async list() {
    return ok(await this.categoryService.getList());
  }

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: "创建分类" })
  @ApiBody({ schema: toSwaggerSchema(createCategorySchema) })
  @ApiWrappedResponse("创建的分类", CategorySchema, 201)
  @ApiErrorResponses(400, 401)
  async create(@Body(new ZodValidationPipe(createCategorySchema)) body: Parameters<CategoryService["create"]>[0]) {
    return created(await this.categoryService.create(body), "创建成功");
  }

  @ApiBearerAuth()
  @Put(":id")
  @ApiOperation({ summary: "更新分类" })
  @ApiIdParam()
  @ApiBody({ schema: toSwaggerSchema(updateCategorySchema) })
  @ApiWrappedResponse("更新后的分类", CategorySchema)
  @ApiErrorResponses(400, 401, 404)
  async update(
    @Param(new ZodValidationPipe(categoryIdParamSchema, raw)) params: { id: string },
    @Body(new ZodValidationPipe(updateCategorySchema)) body: Parameters<CategoryService["update"]>[1]
  ) {
    return ok(await this.categoryService.update(BigInt(params.id), body), "更新成功");
  }

  @ApiBearerAuth()
  @Delete(":id")
  @ApiOperation({ summary: "删除分类" })
  @ApiIdParam()
  @ApiWrappedResponse("删除结果", { type: "object", nullable: true })
  @ApiErrorResponses(401, 404)
  async remove(@Param(new ZodValidationPipe(categoryIdParamSchema, raw)) params: { id: string }) {
    await this.categoryService.delete(BigInt(params.id));
    return ok(null, "删除成功");
  }
}

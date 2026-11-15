import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import {
  articleListQuerySchema,
  createArticleSchema,
  idParamSchema,
  paginationQuerySchema,
  slugParamSchema,
  updateArticleSchema,
} from "@blog/shared/schema/article";
import { CacheTTL, ClearCache, CurrentUser, Public, Roles } from "../../common/decorators.js";
import type { AuthUser } from "../../common/types.js";
import { ROLE } from "../../config/constants.js";
import { created, ok, page } from "../../common/response.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import {
  ApiErrorResponses,
  fieldOf,
  ApiIdParam,
  ApiPaginationResponse,
  ApiSlugParam,
  ApiWrappedResponse,
  toSwaggerSchema,
} from "../../common/swagger.js";
import { ArticleService } from "./article.service.js";

const raw = { transform: false } as const;

/** 聚合缓存 pattern（列表/归档/统计都受影响） */
const AGGREGATE = [
  "api:GET:/api/articles/published*",
  "api:GET:/api/articles/archive*",
  "api:GET:/api/articles/stats*",
];

/** 单篇文章详情 pattern（id + slug 两种访问方式，与旧版 detailPatterns 一致） */
const detailPatterns = (id: string): string[] => [`api:GET:/api/articles/${id}`, "api:GET:/api/articles/slug*"];

const PublishedListQuery = toSwaggerSchema(paginationQuerySchema, {
  page: "页码（从 1 开始）",
  pageSize: "每页数量（1-100）",
});

const ArticleListQuery = toSwaggerSchema(articleListQuerySchema, {
  status: "文章状态：0 草稿 / 1 已发布 / 2 回收站",
  categoryId: "分类 ID",
  authorId: "作者 ID",
  tagId: "标签 ID",
  isTop: "是否置顶：0 否 / 1 是",
  isRecommend: "是否推荐：0 否 / 1 是",
  keyword: "标题/内容关键词",
});

const CreateArticleBody = toSwaggerSchema(createArticleSchema);
const UpdateArticleBody = toSwaggerSchema(updateArticleSchema);

const ArticleSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    title: { type: "string", example: "NestJS 重构实践" },
    slug: { type: "string", example: "nestjs-refactor" },
    summary: { type: "string", nullable: true },
    content: { type: "string" },
    coverImage: { type: "string", nullable: true },
    categoryId: { type: "integer", nullable: true },
    status: { type: "integer", example: 1 },
    viewCount: { type: "integer", example: 128 },
    likeCount: { type: "integer", example: 6 },
    commentCount: { type: "integer", example: 3 },
    isTop: { type: "integer", example: 0 },
    isRecommend: { type: "integer", example: 1 },
    publishedAt: { type: "string", format: "date-time", nullable: true },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" },
  },
  required: ["id", "title", "slug"],
};

@ApiTags("文章")
@Controller("articles")
export class ArticleController {
  constructor(private readonly articleService: ArticleService) {}

  @Public()
  @CacheTTL(60)
  @Get("published")
  @ApiOperation({
    summary: "已发布文章列表",
    description: "公开接口，响应缓存 60 秒。",
  })
  @ApiQuery({ name: "page", schema: fieldOf(PublishedListQuery, "page") })
  @ApiQuery({ name: "pageSize", schema: fieldOf(PublishedListQuery, "pageSize") })
  @ApiPaginationResponse("已发布文章列表", toSwaggerSchema({ type: "array", items: ArticleSchema }))
  async publishedList(
    @Query(new ZodValidationPipe(paginationQuerySchema, raw))
    query: Record<string, unknown>
  ) {
    const { page: pageNum = 1, pageSize = 10 } = query;
    const result = await this.articleService.getPublishedList(Number(pageNum), Number(pageSize));
    return page(result.rows, Number(pageNum), Number(pageSize), result.count);
  }

  @Public()
  @CacheTTL(60)
  @Get("archive")
  @ApiOperation({
    summary: "归档数据",
    description: "按年月聚合文章数量，公开接口，响应缓存 60 秒。",
  })
  @ApiWrappedResponse(
    "归档数据",
    toSwaggerSchema({
      type: "array",
      items: {
        type: "object",
        properties: {
          year: { type: "integer", example: 2026 },
          month: { type: "integer", example: 11 },
          count: { type: "integer", example: 4 },
          articles: { type: "array", items: ArticleSchema },
        },
      },
    })
  )
  async archive() {
    return ok(await this.articleService.getArchive());
  }

  @Public()
  @CacheTTL(60)
  @Get("stats")
  @ApiOperation({ summary: "文章统计", description: "公开接口，响应缓存 60 秒。" })
  @ApiWrappedResponse(
    "统计结果",
    toSwaggerSchema({
      type: "object",
      properties: {
        total: { type: "integer", example: 42 },
        published: { type: "integer", example: 36 },
        draft: { type: "integer", example: 4 },
        trash: { type: "integer", example: 2 },
        totalViews: { type: "integer", example: 10240 },
      },
    })
  )
  async stats() {
    return ok(await this.articleService.getStats());
  }

  @Public()
  @CacheTTL(60, (ctx) => ctx.switchToHttp().getRequest().params.slug)
  @Get("slug/:slug")
  @ApiOperation({
    summary: "通过 slug 获取文章详情",
    description: "公开接口，按 slug 维度缓存 60 秒。",
  })
  @ApiSlugParam()
  @ApiWrappedResponse("文章详情", toSwaggerSchema(ArticleSchema))
  @ApiErrorResponses(404)
  async detailBySlug(@Param(new ZodValidationPipe(slugParamSchema, raw)) params: { slug: string }) {
    return ok(await this.articleService.getBySlug(params.slug));
  }

  @Public()
  @CacheTTL(60)
  @Get(":id")
  @ApiOperation({ summary: "通过 ID 获取文章详情", description: "公开接口，响应缓存 60 秒。" })
  @ApiIdParam()
  @ApiWrappedResponse("文章详情", toSwaggerSchema(ArticleSchema))
  @ApiErrorResponses(400, 404)
  async detail(@Param(new ZodValidationPipe(idParamSchema, raw)) params: { id: string }) {
    const id = params.id;
    if (!id || !/^-?\d+$/.test(id)) {
      // 与旧版 this.fail(res, 400, "ID 必须是整数") 保持一致
      throw new BadRequestException("ID 必须是整数");
    }
    return ok(await this.articleService.getById(BigInt(id)));
  }

  @ApiBearerAuth()
  @CacheTTL(60)
  @Get()
  @ApiOperation({ summary: "文章列表（含草稿/回收站）", description: "需要登录，响应缓存 60 秒。" })
  @ApiQuery({
    name: "page",
    schema: fieldOf(ArticleListQuery, "page"),
  })
  @ApiQuery({
    name: "pageSize",
    schema: fieldOf(ArticleListQuery, "pageSize"),
  })
  @ApiQuery({
    name: "status",
    required: false,
    schema: fieldOf(ArticleListQuery, "status"),
  })
  @ApiQuery({
    name: "categoryId",
    required: false,
    schema: fieldOf(ArticleListQuery, "categoryId"),
  })
  @ApiQuery({
    name: "authorId",
    required: false,
    schema: fieldOf(ArticleListQuery, "authorId"),
  })
  @ApiQuery({
    name: "tagId",
    required: false,
    schema: fieldOf(ArticleListQuery, "tagId"),
  })
  @ApiQuery({
    name: "isTop",
    required: false,
    schema: fieldOf(ArticleListQuery, "isTop"),
  })
  @ApiQuery({
    name: "isRecommend",
    required: false,
    schema: fieldOf(ArticleListQuery, "isRecommend"),
  })
  @ApiQuery({
    name: "keyword",
    required: false,
    schema: fieldOf(ArticleListQuery, "keyword"),
  })
  @ApiPaginationResponse("文章列表", toSwaggerSchema({ type: "array", items: ArticleSchema }))
  @ApiErrorResponses(401)
  async list(
    @Query(new ZodValidationPipe(articleListQuerySchema, raw))
    query: Record<string, unknown>
  ) {
    const { page: pageNum = 1, pageSize = 10, ...rest } = query;
    const result = await this.articleService.getList(rest, Number(pageNum), Number(pageSize));
    return page(result.rows, Number(pageNum), Number(pageSize), result.count);
  }

  @ApiBearerAuth()
  @ClearCache(AGGREGATE)
  @Post()
  @ApiOperation({
    summary: "创建文章",
    description: "成功后清除列表/归档/统计缓存。正文将同步索引到 Meilisearch。",
  })
  @ApiBody({ schema: toSwaggerSchema(CreateArticleBody) })
  @ApiWrappedResponse("创建的文章", toSwaggerSchema(ArticleSchema), 201)
  @ApiErrorResponses(400, 401)
  async create(
    @Body(new ZodValidationPipe(createArticleSchema)) body: Parameters<ArticleService["create"]>[0],
    @CurrentUser() user: AuthUser
  ) {
    return created(await this.articleService.create(body, user.id), "创建成功");
  }

  @ApiBearerAuth()
  @ClearCache((req): string[] => [...AGGREGATE, ...detailPatterns(String(req.params.id))])
  @Put(":id")
  @ApiOperation({ summary: "更新文章", description: "成功后清除聚合缓存与本文详情缓存。" })
  @ApiIdParam()
  @ApiBody({ schema: toSwaggerSchema(UpdateArticleBody) })
  @ApiWrappedResponse("更新后的文章", toSwaggerSchema(ArticleSchema))
  @ApiErrorResponses(400, 401, 404)
  async update(
    @Param(new ZodValidationPipe(idParamSchema, raw)) params: { id: string },
    @Body(new ZodValidationPipe(updateArticleSchema)) body: Parameters<ArticleService["update"]>[1]
  ) {
    return ok(await this.articleService.update(BigInt(params.id), body), "更新成功");
  }

  @ApiBearerAuth()
  @ClearCache((req): string[] => [...AGGREGATE, ...detailPatterns(String(req.params.id))])
  @Delete(":id")
  @ApiOperation({ summary: "删除文章（移至回收站）" })
  @ApiIdParam()
  @ApiWrappedResponse("删除结果", { type: "object", nullable: true })
  @ApiErrorResponses(401, 404)
  async remove(@Param(new ZodValidationPipe(idParamSchema, raw)) params: { id: string }) {
    await this.articleService.delete(BigInt(params.id));
    return ok(null, "删除成功");
  }

  @ApiBearerAuth()
  @ClearCache((req): string[] => [...AGGREGATE, ...detailPatterns(String(req.params.id))])
  @Post(":id/restore")
  @ApiOperation({ summary: "从回收站恢复文章" })
  @ApiIdParam()
  @ApiWrappedResponse("恢复结果", { type: "object", nullable: true })
  @ApiErrorResponses(401, 404)
  async restore(@Param(new ZodValidationPipe(idParamSchema, raw)) params: { id: string }) {
    await this.articleService.restore(BigInt(params.id));
    return ok(null, "恢复成功");
  }

  @ApiBearerAuth()
  @Roles(ROLE.ADMIN)
  @ClearCache((req): string[] => [...AGGREGATE, ...detailPatterns(String(req.params.id))])
  @Delete(":id/force")
  @ApiOperation({ summary: "彻底删除文章（管理员）" })
  @ApiIdParam()
  @ApiWrappedResponse("删除结果", { type: "object", nullable: true })
  @ApiErrorResponses(401, 403, 404)
  async forceDelete(@Param(new ZodValidationPipe(idParamSchema, raw)) params: { id: string }) {
    await this.articleService.forceDelete(BigInt(params.id));
    return ok(null, "彻底删除成功");
  }

  @Public()
  @ClearCache((req): string[] => detailPatterns(String(req.params.id)))
  @Post(":id/like")
  @ApiOperation({ summary: "点赞文章", description: "公开接口，成功后清除本文详情缓存。" })
  @ApiIdParam()
  @ApiWrappedResponse("点赞结果", { type: "object", nullable: true })
  @ApiErrorResponses(404)
  async like(@Param(new ZodValidationPipe(idParamSchema, raw)) params: { id: string }) {
    await this.articleService.like(BigInt(params.id));
    return ok(null, "点赞成功");
  }
}

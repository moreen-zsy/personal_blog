import { BadRequestException, Controller, Get, Query } from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { searchQuerySchema } from "@blog/shared/schema/search";
import { Public } from "../../common/decorators.js";
import { ok } from "../../common/response.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import { ApiErrorResponses, ApiWrappedResponse, fieldOf, toSwaggerSchema } from "../../common/swagger.js";
import { SearchService } from "./search.service.js";

const SearchQuery = toSwaggerSchema(searchQuerySchema, {
  q: "搜索关键词（必填，1-100 字符）",
  page: "页码（从 1 开始）",
  pageSize: "每页数量（1-50）",
  categoryId: "分类 ID 过滤",
  recommend: "仅推荐：1 只返回推荐文章",
  sort: "排序方式",
});

const HitSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 7 },
    title: { type: "string", example: "NestJS 重构实践" },
    slug: { type: "string", example: "nestjs-refactor" },
    summary: { type: "string", nullable: true },
    coverImage: { type: "string", nullable: true },
    categoryId: { type: "integer", nullable: true },
    publishedAt: { type: "string", format: "date-time", nullable: true },
    _formatted: {
      type: "object",
      description: "Meilisearch 高亮后的字段（存在时优先使用）",
      additionalProperties: true,
    },
  },
};

@ApiTags("搜索")
@Controller("search")
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: "全文搜索文章",
    description: "公开接口，基于 Meilisearch，仅检索已发布文章。",
  })
  @ApiQuery({ name: "q", required: true, schema: fieldOf(SearchQuery, "q") })
  @ApiQuery({ name: "page", required: false, schema: fieldOf(SearchQuery, "page") })
  @ApiQuery({ name: "pageSize", required: false, schema: fieldOf(SearchQuery, "pageSize") })
  @ApiQuery({ name: "categoryId", required: false, schema: fieldOf(SearchQuery, "categoryId") })
  @ApiQuery({ name: "recommend", required: false, schema: fieldOf(SearchQuery, "recommend") })
  @ApiQuery({ name: "sort", required: false, schema: fieldOf(SearchQuery, "sort") })
  @ApiWrappedResponse("搜索结果", {
    type: "object",
    properties: {
      hits: { type: "array", items: HitSchema },
      total: { type: "integer", example: 12 },
      page: { type: "integer", example: 1 },
      pageSize: { type: "integer", example: 10 },
      processingTimeMs: { type: "integer", example: 3 },
    },
    required: ["hits", "total"],
  })
  @ApiErrorResponses(400)
  async articles(
    @Query(new ZodValidationPipe(searchQuerySchema, { transform: false })) query: Record<string, unknown>
  ) {
    const q = String(query.q || "");
    const pageNum = Math.max(1, Number(query.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(query.pageSize) || 10));

    if (!q.trim()) {
      // 与旧版 this.fail(res, 400, "搜索关键词不能为空") 保持一致
      throw new BadRequestException("搜索关键词不能为空");
    }

    // 构建过滤器（Meilisearch 过滤语法）
    const filters: string[] = ["status = 1"];
    if (query.categoryId) {
      filters.push(`categoryId = ${Number(query.categoryId)}`);
    }
    if (query.recommend === "1") {
      filters.push("isRecommend = 1");
    }

    // 排序字段白名单，防止任意 sort 注入
    const sortMap: Record<string, string> = {
      "publishedAt:desc": "publishedAt:desc",
      "publishedAt:asc": "publishedAt:asc",
      "viewCount:desc": "viewCount:desc",
      "likeCount:desc": "likeCount:desc",
      "commentCount:desc": "commentCount:desc",
    };
    const sortStr = query.sort ? sortMap[String(query.sort)] : "publishedAt:desc";
    const sort = sortStr ? [sortStr] : undefined;

    const result = await this.searchService.searchArticles(q.trim(), pageNum, pageSize, filters.join(" AND "), sort);

    return ok(result, "搜索成功");
  }
}

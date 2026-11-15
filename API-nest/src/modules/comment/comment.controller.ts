import { Body, Controller, Delete, Get, Headers, Param, Post, Put, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import {
  commentByArticleParamSchema,
  commentIdParamSchema,
  commentPaginationQuerySchema,
  createCommentSchema,
  replyCommentSchema,
  updateCommentSchema,
} from "@blog/shared/schema/comment";
import { CurrentUser, OptionalAuth, Public, Roles } from "../../common/decorators.js";
import type { AuthUser } from "../../common/types.js";
import { ROLE } from "../../config/constants.js";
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
import { CommentService } from "./comment.service.js";

const raw = { transform: false } as const;

const CommentSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    articleId: { type: "integer", example: 7 },
    parentId: { type: "integer", nullable: true },
    userId: { type: "integer", nullable: true },
    nickname: { type: "string", nullable: true, example: "路人甲" },
    email: { type: "string", nullable: true },
    website: { type: "string", nullable: true },
    content: { type: "string", example: "写得很好！" },
    status: { type: "integer", example: 1, description: "0 待审核 / 1 已通过 / 2 已拒绝" },
    ip: { type: "string", nullable: true },
    createdAt: { type: "string", format: "date-time" },
    replies: { type: "array", items: { $ref: "#/components/schemas/Comment" } },
  },
  required: ["id", "articleId", "content"],
};

const PendingQuery = toSwaggerSchema(commentPaginationQuerySchema, {
  page: "页码（从 1 开始）",
  pageSize: "每页数量（1-50）",
});

@ApiTags("评论")
@Controller("comments")
export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  @Public()
  @Get("article/:articleId")
  @ApiOperation({ summary: "某篇文章的评论", description: "公开接口，仅返回已审核评论。" })
  @ApiParam({ name: "articleId", schema: { type: "integer", minimum: 1 }, description: "文章 ID" })
  @ApiQuery({ name: "page", required: false, schema: fieldOf(PendingQuery, "page") })
  @ApiQuery({ name: "pageSize", required: false, schema: fieldOf(PendingQuery, "pageSize") })
  @ApiPaginationResponse("评论列表", CommentSchema)
  @ApiErrorResponses(400)
  async byArticle(
    @Param(new ZodValidationPipe(commentByArticleParamSchema, raw)) params: { articleId: string },
    @Query(new ZodValidationPipe(commentPaginationQuerySchema, raw)) query: Record<string, unknown>
  ) {
    const { page: pageNum = 1, pageSize = 20 } = query;
    const result = await this.commentService.getByArticle(BigInt(params.articleId), Number(pageNum), Number(pageSize));
    return page(result.rows, Number(pageNum), Number(pageSize), result.count);
  }

  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: "评论列表（后台）", description: "需要登录。" })
  @ApiQuery({ name: "page", required: false, schema: { type: "integer", default: 1, minimum: 1 } })
  @ApiQuery({ name: "pageSize", required: false, schema: { type: "integer", default: 20, minimum: 1 } })
  @ApiQuery({ name: "status", required: false, schema: { type: "integer", enum: [0, 1, 2] } })
  @ApiQuery({ name: "articleId", required: false, schema: { type: "integer", minimum: 1 } })
  @ApiPaginationResponse("评论列表", CommentSchema)
  @ApiErrorResponses(401)
  async list(@Query() query: Record<string, unknown>) {
    const { page: pageNum = 1, pageSize = 20, ...rest } = query;
    const result = await this.commentService.getList(rest, Number(pageNum), Number(pageSize));
    return page(result.rows, Number(pageNum), Number(pageSize), result.count);
  }

  @ApiBearerAuth()
  @Roles(ROLE.ADMIN)
  @Get("pending")
  @ApiOperation({ summary: "待审核评论（管理员）" })
  @ApiQuery({ name: "page", required: false, schema: fieldOf(PendingQuery, "page") })
  @ApiQuery({ name: "pageSize", required: false, schema: fieldOf(PendingQuery, "pageSize") })
  @ApiPaginationResponse("待审核评论", CommentSchema)
  @ApiErrorResponses(401, 403)
  async pending(@Query() query: Record<string, unknown>) {
    const { page: pageNum = 1, pageSize = 20 } = query;
    const result = await this.commentService.getPending(Number(pageNum), Number(pageSize));
    return page(result.rows, Number(pageNum), Number(pageSize), result.count);
  }

  @ApiHeader({
    name: "User-Agent",
    required: false,
    description: "可选。用于记录评论来源，携带有效 token 时会记录为登录用户发言。",
  })
  @OptionalAuth()
  @Post()
  @ApiOperation({
    summary: "发表评论",
    description: "匿名可发；携带有效 token 时记录用户。默认进入待审核状态（取决于站点配置）。",
  })
  @ApiBody({ schema: toSwaggerSchema(createCommentSchema) })
  @ApiWrappedResponse("评论成功", CommentSchema, 201)
  @ApiErrorResponses(400, 404)
  async create(
    @Body(new ZodValidationPipe(createCommentSchema)) body: Parameters<CommentService["create"]>[0],
    @CurrentUser() user: AuthUser | undefined,
    @Req() req: Request,
    @Headers("user-agent") userAgent: string | undefined
  ) {
    const ip = req.ip || "0.0.0.0";
    const comment = await this.commentService.create(body, user?.id, ip, userAgent || "");
    return created(comment, "评论成功");
  }

  @ApiHeader({
    name: "User-Agent",
    required: false,
    description: "可选。用于记录评论来源，携带有效 token 时会记录为登录用户发言。",
  })
  @OptionalAuth()
  @Post(":id/reply")
  @ApiOperation({ summary: "回复评论", description: "匿名可发；携带有效 token 时记录用户。" })
  @ApiIdParam("id", "父评论 ID")
  @ApiBody({ schema: toSwaggerSchema(replyCommentSchema) })
  @ApiWrappedResponse("回复成功", CommentSchema, 201)
  @ApiErrorResponses(400, 404)
  async reply(
    @Param(new ZodValidationPipe(commentIdParamSchema, raw)) params: { id: string },
    @Body(new ZodValidationPipe(replyCommentSchema)) body: Parameters<CommentService["reply"]>[1],
    @CurrentUser() user: AuthUser | undefined,
    @Req() req: Request,
    @Headers("user-agent") userAgent: string | undefined
  ) {
    const ip = req.ip || "0.0.0.0";
    const comment = await this.commentService.reply(BigInt(params.id), body, user?.id, ip, userAgent || "");
    return created(comment, "回复成功");
  }

  @ApiBearerAuth()
  @Put(":id")
  @ApiOperation({ summary: "更新评论" })
  @ApiIdParam()
  @ApiBody({ schema: toSwaggerSchema(updateCommentSchema) })
  @ApiWrappedResponse("更新后的评论", CommentSchema)
  @ApiErrorResponses(400, 401, 404)
  async update(
    @Param(new ZodValidationPipe(commentIdParamSchema, raw)) params: { id: string },
    @Body(new ZodValidationPipe(updateCommentSchema)) body: Parameters<CommentService["update"]>[1]
  ) {
    return ok(await this.commentService.update(BigInt(params.id), body), "更新成功");
  }

  @ApiBearerAuth()
  @Roles(ROLE.ADMIN)
  @Put(":id/approve")
  @ApiOperation({ summary: "审核通过（管理员）" })
  @ApiIdParam()
  @ApiWrappedResponse("审核通过", { type: "object", nullable: true })
  @ApiErrorResponses(401, 403, 404)
  async approve(@Param(new ZodValidationPipe(commentIdParamSchema, raw)) params: { id: string }) {
    await this.commentService.approve(BigInt(params.id));
    return ok(null, "审核通过");
  }

  @ApiBearerAuth()
  @Roles(ROLE.ADMIN)
  @Put(":id/reject")
  @ApiOperation({ summary: "拒绝评论（管理员）" })
  @ApiIdParam()
  @ApiWrappedResponse("已拒绝", { type: "object", nullable: true })
  @ApiErrorResponses(401, 403, 404)
  async reject(@Param(new ZodValidationPipe(commentIdParamSchema, raw)) params: { id: string }) {
    await this.commentService.reject(BigInt(params.id));
    return ok(null, "已拒绝");
  }

  @ApiBearerAuth()
  @Delete(":id")
  @ApiOperation({ summary: "删除评论" })
  @ApiIdParam()
  @ApiWrappedResponse("删除结果", { type: "object", nullable: true })
  @ApiErrorResponses(401, 404)
  async remove(@Param(new ZodValidationPipe(commentIdParamSchema, raw)) params: { id: string }) {
    await this.commentService.delete(BigInt(params.id));
    return ok(null, "删除成功");
  }

  @ApiBearerAuth()
  @Roles(ROLE.ADMIN)
  @Get("stats")
  @ApiOperation({ summary: "评论统计（管理员）" })
  @ApiWrappedResponse(
    "统计结果",
    toSwaggerSchema({
      type: "object",
      properties: {
        total: { type: "integer", example: 120 },
        pending: { type: "integer", example: 3 },
        approved: { type: "integer", example: 110 },
        rejected: { type: "integer", example: 7 },
      },
    })
  )
  @ApiErrorResponses(401, 403)
  async stats() {
    return ok(await this.commentService.getStats());
  }
}

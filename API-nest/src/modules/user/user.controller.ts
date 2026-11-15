import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import {
  createUserSchema,
  updateUserRoleSchema,
  updateUserSchema,
  updateUserStatusSchema,
  userIdParamSchema,
  userListQuerySchema,
} from "@blog/shared/schema/user";
import { Roles } from "../../common/decorators.js";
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
import { UserService } from "./user.service.js";

const raw = { transform: false } as const;

const UserSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    username: { type: "string", example: "alice" },
    nickname: { type: "string", nullable: true },
    email: { type: "string", format: "email", nullable: true },
    avatar: { type: "string", nullable: true },
    bio: { type: "string", nullable: true },
    role: { type: "integer", example: 0, description: "0 普通用户 / 1 管理员" },
    status: { type: "integer", example: 1, description: "0 禁用 / 1 正常" },
    createdAt: { type: "string", format: "date-time" },
  },
  required: ["id", "username"],
};

const UserListQuery = toSwaggerSchema(userListQuerySchema, {
  page: "页码（从 1 开始）",
  pageSize: "每页数量（1-100）",
  keyword: "用户名 / 昵称 / 邮箱关键词",
  status: "状态：0 禁用 / 1 正常",
  role: "角色：0 普通用户 / 1 管理员",
});

@ApiTags("用户")
@ApiBearerAuth()
@Controller("users")
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Roles(ROLE.ADMIN)
  @Get()
  @ApiOperation({ summary: "用户列表（管理员）" })
  @ApiQuery({ name: "page", required: false, schema: fieldOf(UserListQuery, "page") })
  @ApiQuery({ name: "pageSize", required: false, schema: fieldOf(UserListQuery, "pageSize") })
  @ApiQuery({ name: "keyword", required: false, schema: fieldOf(UserListQuery, "keyword") })
  @ApiQuery({ name: "status", required: false, schema: fieldOf(UserListQuery, "status") })
  @ApiQuery({ name: "role", required: false, schema: fieldOf(UserListQuery, "role") })
  @ApiPaginationResponse("用户列表", UserSchema)
  @ApiErrorResponses(401, 403)
  async list(@Query(new ZodValidationPipe(userListQuerySchema, { transform: false })) query: Record<string, unknown>) {
    const { page: pageNum = 1, pageSize = 10, ...rest } = query;
    const result = await this.userService.getList(rest, Number(pageNum), Number(pageSize));
    return page(result.rows, Number(pageNum), Number(pageSize), result.count);
  }

  @Roles(ROLE.ADMIN)
  @Post()
  @ApiOperation({ summary: "创建用户（管理员）" })
  @ApiBody({ schema: toSwaggerSchema(createUserSchema) })
  @ApiWrappedResponse("创建的用户", UserSchema, 201)
  @ApiErrorResponses(400, 401, 403, 409)
  async create(@Body(new ZodValidationPipe(createUserSchema)) body: Parameters<UserService["create"]>[0]) {
    return created(await this.userService.create(body), "创建成功");
  }

  @Roles(ROLE.ADMIN)
  @Put(":id/status")
  @ApiOperation({ summary: "更新用户状态（管理员）" })
  @ApiIdParam("id", "用户 ID")
  @ApiBody({ schema: toSwaggerSchema(updateUserStatusSchema) })
  @ApiWrappedResponse("状态更新成功", { type: "object", nullable: true })
  @ApiErrorResponses(400, 401, 403, 404)
  async updateStatus(
    @Param(new ZodValidationPipe(userIdParamSchema, raw)) params: { id: string },
    @Body(new ZodValidationPipe(updateUserStatusSchema)) body: { status: number }
  ) {
    await this.userService.updateStatus(BigInt(params.id), Number(body.status));
    return ok(null, "状态更新成功");
  }

  @Roles(ROLE.ADMIN)
  @Put(":id/role")
  @ApiOperation({ summary: "更新用户角色（管理员）" })
  @ApiIdParam("id", "用户 ID")
  @ApiBody({ schema: toSwaggerSchema(updateUserRoleSchema) })
  @ApiWrappedResponse("角色更新成功", { type: "object", nullable: true })
  @ApiErrorResponses(400, 401, 403, 404)
  async updateRole(
    @Param(new ZodValidationPipe(userIdParamSchema, raw)) params: { id: string },
    @Body(new ZodValidationPipe(updateUserRoleSchema)) body: { role: number }
  ) {
    await this.userService.updateRole(BigInt(params.id), Number(body.role));
    return ok(null, "角色更新成功");
  }

  @Roles(ROLE.ADMIN)
  @Delete(":id")
  @ApiOperation({ summary: "删除用户（管理员）" })
  @ApiIdParam("id", "用户 ID")
  @ApiWrappedResponse("删除结果", { type: "object", nullable: true })
  @ApiErrorResponses(401, 403, 404)
  async remove(@Param(new ZodValidationPipe(userIdParamSchema, raw)) params: { id: string }) {
    await this.userService.delete(BigInt(params.id));
    return ok(null, "删除成功");
  }

  @Get(":id")
  @ApiOperation({ summary: "用户详情" })
  @ApiIdParam("id", "用户 ID")
  @ApiWrappedResponse("用户详情", UserSchema)
  @ApiErrorResponses(400, 401, 404)
  async detail(@Param(new ZodValidationPipe(userIdParamSchema, raw)) params: { id: string }) {
    return ok(await this.userService.getById(BigInt(params.id)));
  }

  @Put(":id")
  @ApiOperation({ summary: "更新用户（本人/管理员）" })
  @ApiIdParam("id", "用户 ID")
  @ApiBody({ schema: toSwaggerSchema(updateUserSchema) })
  @ApiWrappedResponse("更新后的用户", UserSchema)
  @ApiErrorResponses(400, 401, 403, 404)
  async update(
    @Param(new ZodValidationPipe(userIdParamSchema, raw)) params: { id: string },
    @Body(new ZodValidationPipe(updateUserSchema)) body: Parameters<UserService["update"]>[1]
  ) {
    return ok(await this.userService.update(BigInt(params.id), body), "更新成功");
  }
}

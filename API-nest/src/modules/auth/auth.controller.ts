import { Body, Controller, Get, Post, Put, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { changePasswordSchema, loginSchema, registerSchema, sendCodeSchema } from "@blog/shared/schema/auth";
import { CurrentUser, Public } from "../../common/decorators.js";
import type { AuthUser } from "../../common/types.js";
import { created, ok } from "../../common/response.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import { ApiErrorResponses, ApiWrappedResponse, toSwaggerSchema } from "../../common/swagger.js";
import { AuthService } from "./auth.service.js";

const UserSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    username: { type: "string", example: "alice" },
    nickname: { type: "string", example: "Alice", nullable: true },
    email: { type: "string", format: "email", nullable: true },
    avatar: { type: "string", nullable: true },
    bio: { type: "string", nullable: true },
    role: { type: "integer", example: 0, description: "0 普通用户 / 1 管理员" },
    status: { type: "integer", example: 1 },
    createdAt: { type: "string", format: "date-time" },
  },
  required: ["id", "username"],
};

const LoginResultSchema = {
  type: "object",
  properties: {
    token: { type: "string", example: "eyJhbGciOiJIUzI1NiIs..." },
    user: UserSchema,
  },
  required: ["token", "user"],
};

@ApiTags("认证")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post("login")
  @ApiOperation({
    summary: "用户登录",
    description: "用户名 + 密码登录，成功返回 JWT token 与用户信息。",
  })
  @ApiBody({ schema: toSwaggerSchema(loginSchema) })
  @ApiWrappedResponse("登录成功", LoginResultSchema, 200)
  @ApiErrorResponses(400, 401)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: Parameters<AuthService["login"]>[0],
    @Req() req: Request
  ) {
    const ip = req.ip || req.socket.remoteAddress || "";
    return ok(await this.authService.login(body, ip), "登录成功");
  }

  @Public()
  @Post("send-code")
  @ApiOperation({
    summary: "发送邮箱验证码",
    description: "用于注册 / 找回密码 / 邮箱登录，验证码 6 位数字。",
  })
  @ApiBody({ schema: toSwaggerSchema(sendCodeSchema) })
  @ApiWrappedResponse("验证码已发送", { type: "object", nullable: true })
  @ApiErrorResponses(400)
  async sendCode(@Body(new ZodValidationPipe(sendCodeSchema)) body: Parameters<AuthService["sendCode"]>[0]) {
    await this.authService.sendCode(body);
    return ok(null, "验证码已发送");
  }

  @Public()
  @Post("register")
  @ApiOperation({ summary: "用户注册", description: "需要邮箱验证码。注册成功返回创建的用户信息。" })
  @ApiBody({ schema: toSwaggerSchema(registerSchema) })
  @ApiWrappedResponse("注册成功", LoginResultSchema, 201)
  @ApiErrorResponses(400)
  async register(@Body(new ZodValidationPipe(registerSchema)) body: Parameters<AuthService["register"]>[0]) {
    return created(await this.authService.register(body), "注册成功");
  }

  @ApiBearerAuth()
  @Get("me")
  @ApiOperation({ summary: "获取当前登录用户信息" })
  @ApiWrappedResponse("当前用户", UserSchema)
  @ApiErrorResponses(401, 404)
  async me(@CurrentUser() user: AuthUser) {
    return ok(await this.authService.getCurrentUser(user.id));
  }

  @ApiBearerAuth()
  @Put("change-password")
  @ApiOperation({ summary: "修改当前用户密码" })
  @ApiBody({ schema: toSwaggerSchema(changePasswordSchema) })
  @ApiWrappedResponse("密码修改成功", { type: "object", nullable: true })
  @ApiErrorResponses(400, 401)
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(changePasswordSchema)) body: Parameters<AuthService["changePassword"]>[1]
  ) {
    await this.authService.changePassword(user.id, body);
    return ok(null, "密码修改成功");
  }
}

import { Body, Controller, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import { sendBatchMailSchema } from "@blog/shared/schema/mail";
import { Roles } from "../../common/decorators.js";
import { ROLE } from "../../config/constants.js";
import { ok } from "../../common/response.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import { ApiErrorResponses, ApiWrappedResponse, toSwaggerSchema } from "../../common/swagger.js";
import { MailService } from "./mail.service.js";

@ApiTags("邮件")
@ApiBearerAuth()
@Controller("mails")
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Roles(ROLE.ADMIN)
  @Post("send")
  @ApiOperation({
    summary: "批量发送邮件（管理员）",
    description: "收件人可为邮箱字符串或 `{ to, data }` 对象，`data` 用于模板变量替换。",
  })
  @ApiBody({ schema: toSwaggerSchema(sendBatchMailSchema) })
  @ApiWrappedResponse("批量发送结果", {
    type: "object",
    properties: {
      total: { type: "integer", example: 2 },
      success: { type: "integer", example: 2 },
      failed: { type: "integer", example: 0 },
      failures: {
        type: "array",
        items: {
          type: "object",
          properties: {
            to: { type: "string", format: "email" },
            reason: { type: "string" },
          },
        },
      },
    },
  })
  @ApiErrorResponses(400, 401, 403)
  async sendBatch(@Body(new ZodValidationPipe(sendBatchMailSchema)) body: Parameters<MailService["sendBatch"]>[0]) {
    return ok(await this.mailService.sendBatch(body), "批量发送完成");
  }
}

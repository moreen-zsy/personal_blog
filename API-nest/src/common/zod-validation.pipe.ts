import {
    ArgumentMetadata,
    BadRequestException,
    Injectable,
    PipeTransform,
} from "@nestjs/common";
import { z } from "zod";

/**
 * 基于 zod 的请求校验管道
 *
 * 对齐旧版 validate 中间件（API/src/middlewares/validate.ts）：
 *   - body        → 校验并返回解析后的数据（旧版会把 parsed.data 写回 req.body）
 *   - query/params → 仅校验、返回原始值（旧版控制器消费的始终是原始字符串）
 *   - 失败        → 400 { code: 400, message: "参数校验失败", errors: [{field, message}] }
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
    constructor(
        private readonly schema: z.ZodType,
        private readonly options: { transform?: boolean } = {}
    ) {}

    transform(value: unknown, _metadata: ArgumentMetadata) {
        const parsed = this.schema.safeParse(value);
        if (!parsed.success) {
            throw new BadRequestException({
                message: "参数校验失败",
                errors: parsed.error.issues.map((issue) => ({
                    field:
                        issue.path.join(".") ||
                        (issue as { code?: string }).code ||
                        "value",
                    message: issue.message,
                })),
            });
        }
        return this.options.transform === false ? value : parsed.data;
    }
}

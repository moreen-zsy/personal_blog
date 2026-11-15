import { Injectable } from "@nestjs/common";
import { authService } from "../../services/auth.service.js";

/**
 * 认证服务（Nest 包装）
 *
 * 业务逻辑由迁移自 API/ 的 services/auth.service.ts 提供（保持单一实现），
 * 这里以 @Injectable 类的形式接入 Nest 依赖注入，便于测试时替换。
 */
@Injectable()
export class AuthService {
    readonly login = authService.login;
    readonly register = authService.register;
    readonly sendCode = authService.sendCode;
    readonly getCurrentUser = authService.getCurrentUser;
    readonly changePassword = authService.changePassword;
}

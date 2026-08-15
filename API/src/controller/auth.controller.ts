import { Request, Response, NextFunction } from "express";
import { BaseController } from "./base.js";
import { authService } from "../services/auth.service.js";
/**
 *  注意这里没有调用super()
 */
class AuthController extends BaseController {
  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = req.ip || req.socket.remoteAddress || "";
      const result = await authService.login(req.body, ip);
      this.ok(res, result, "登录成功");
    } catch (err) {
      next(err);
    }
  };

  register = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await authService.register(req.body);
      this.created(res, result, "注册成功");
    } catch (err) {
      next(err);
    }
  };

  sendCode = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await authService.sendCode(req.body);
      this.ok(res, null, "验证码已发送");
    } catch (err) {
      next(err);
    }
  };

  me = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await authService.getCurrentUser(req.user!.id);
      this.ok(res, user);
    } catch (err) {
      next(err);
    }
  };

  changePassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await authService.changePassword(req.user!.id, req.body);
      this.ok(res, null, "密码修改成功");
    } catch (err) {
      next(err);
    }
  };
}
export const authController = new AuthController();

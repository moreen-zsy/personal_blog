import { Request, Response, NextFunction } from "express";
import { BaseController } from "./base.js";
import { userService } from "../services/user.service.js";

class UserController extends BaseController {
  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 10, ...query } = req.query;
      const result = await userService.getList(
        query,
        Number(page),
        Number(pageSize)
      );
      this.page(res, result.rows, Number(page), Number(pageSize), result.count);
    } catch (err) {
      next(err);
    }
  };

  detail = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const user = await userService.getById(BigInt(id));
      this.ok(res, user);
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await userService.create(req.body);
      this.created(res, user, "创建成功");
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const user = await userService.update(BigInt(id), req.body);
      this.ok(res, user, "更新成功");
    } catch (err) {
      next(err);
    }
  };

  updateStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const { status } = req.body;
      await userService.updateStatus(BigInt(id), Number(status));
      this.ok(res, null, "状态更新成功");
    } catch (err) {
      next(err);
    }
  };

  updateRole = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const { role } = req.body;
      await userService.updateRole(BigInt(id), Number(role));
      this.ok(res, null, "角色更新成功");
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      await userService.delete(BigInt(id));
      this.ok(res, null, "删除成功");
    } catch (err) {
      next(err);
    }
  };
}

export const userController = new UserController();

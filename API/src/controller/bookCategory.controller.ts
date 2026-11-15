import { Request, Response, NextFunction } from "express";
import { BaseController } from "./base.js";
import { bookCategoryService } from "../services/bookCategory.service.js";

class BookCategoryController extends BaseController {
  list = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      this.ok(res, await bookCategoryService.getList());
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      this.created(res, await bookCategoryService.create(req.body), "创建成功");
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      this.ok(
        res,
        await bookCategoryService.update(BigInt(String(req.params.id)), req.body),
        "更新成功"
      );
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await bookCategoryService.delete(BigInt(String(req.params.id)));
      this.ok(res, null, "删除成功");
    } catch (err) {
      next(err);
    }
  };
}

export const bookCategoryController = new BookCategoryController();

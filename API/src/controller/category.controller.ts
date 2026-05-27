import { Request, Response, NextFunction } from "express";
import { BaseController } from "./base.js";
import { categoryService } from "../services/category.service.js";

class CategoryController extends BaseController {
  list = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const categories = await categoryService.getList();
      this.ok(res, categories);
    } catch (err) {
      next(err);
    }
  };

  tree = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const tree = await categoryService.getTree();
      this.ok(res, tree);
    } catch (err) {
      next(err);
    }
  };

  withArticleCount = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const categories = await categoryService.getWithArticleCount();
      this.ok(res, categories);
    } catch (err) {
      next(err);
    }
  };

  detail = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const category = await categoryService.getById(BigInt(id as string));
      this.ok(res, category);
    } catch (err) {
      next(err);
    }
  };

  detailBySlug = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { slug } = req.params;
      const category = await categoryService.getBySlug(slug as string);
      this.ok(res, category);
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const category = await categoryService.create(req.body);
      this.created(res, category, "创建成功");
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const category = await categoryService.update(BigInt(id as string), req.body);
      this.ok(res, category, "更新成功");
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await categoryService.delete(BigInt(id as string));
      this.ok(res, null, "删除成功");
    } catch (err) {
      next(err);
    }
  };
}

export const categoryController = new CategoryController();

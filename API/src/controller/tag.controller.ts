import { Request, Response, NextFunction } from "express";
import { BaseController } from "./base.js";
import { tagService } from "../services/tag.service.js";

class TagController extends BaseController {
  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 50, ...query } = req.query;
      const result = await tagService.getList(
        query,
        Number(page),
        Number(pageSize)
      );
      this.page(res, result.rows, Number(page), Number(pageSize), result.count);
    } catch (err) {
      next(err);
    }
  };

  cloud = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const tags = await tagService.getCloud();
      this.ok(res, tags);
    } catch (err) {
      next(err);
    }
  };

  detail = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const tag = await tagService.getById(BigInt(id));
      this.ok(res, tag);
    } catch (err) {
      next(err);
    }
  };

  detailBySlug = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const slug = String(req.params.slug);
      const tag = await tagService.getBySlug(slug);
      this.ok(res, tag);
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tag = await tagService.create(req.body);
      this.created(res, tag, "创建成功");
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const tag = await tagService.update(BigInt(id), req.body);
      this.ok(res, tag, "更新成功");
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      await tagService.delete(BigInt(id));
      this.ok(res, null, "删除成功");
    } catch (err) {
      next(err);
    }
  };
}

export const tagController = new TagController();

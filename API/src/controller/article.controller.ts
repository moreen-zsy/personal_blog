import { Request, Response, NextFunction } from "express";
import { BaseController } from "./base.js";
import { articleService } from "../services/article.service.js";

class ArticleController extends BaseController {
  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 10, ...query } = req.query;
      const result = await articleService.getList(
        query,
        Number(page),
        Number(pageSize)
      );
      this.page(res, result.rows, Number(page), Number(pageSize), result.count);
    } catch (err) {
      next(err);
    }
  };

  publishedList = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 10 } = req.query;
      const result = await articleService.getPublishedList(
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
      const { id } = req.params;
      const article = await articleService.getById(BigInt(id));
      this.ok(res, article);
    } catch (err) {
      next(err);
    }
  };

  detailBySlug = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { slug } = req.params;
      const article = await articleService.getBySlug(slug);
      this.ok(res, article);
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const article = await articleService.create(req.body, req.user!.id);
      this.created(res, article, "创建成功");
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const article = await articleService.update(BigInt(id), req.body);
      this.ok(res, article, "更新成功");
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await articleService.delete(BigInt(id));
      this.ok(res, null, "删除成功");
    } catch (err) {
      next(err);
    }
  };

  restore = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await articleService.restore(BigInt(id));
      this.ok(res, null, "恢复成功");
    } catch (err) {
      next(err);
    }
  };

  forceDelete = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await articleService.forceDelete(BigInt(id));
      this.ok(res, null, "彻底删除成功");
    } catch (err) {
      next(err);
    }
  };

  like = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await articleService.like(BigInt(id));
      this.ok(res, null, "点赞成功");
    } catch (err) {
      next(err);
    }
  };

  archive = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await articleService.getArchive();
      this.ok(res, data);
    } catch (err) {
      next(err);
    }
  };

  stats = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await articleService.getStats();
      this.ok(res, data);
    } catch (err) {
      next(err);
    }
  };
}

export const articleController = new ArticleController();

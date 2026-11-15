import { Request, Response, NextFunction } from "express";
import { BaseController } from "./base.js";
import { commentService } from "../services/comment.service.js";

class CommentController extends BaseController {
  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 20, ...query } = req.query;
      const result = await commentService.getList(
        query,
        Number(page),
        Number(pageSize)
      );
      this.page(res, result.rows, Number(page), Number(pageSize), result.count);
    } catch (err) {
      next(err);
    }
  };

  byArticle = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const articleId = String(req.params.articleId);
      const { page = 1, pageSize = 20 } = req.query;
      const result = await commentService.getByArticle(
        BigInt(articleId),
        Number(page),
        Number(pageSize)
      );
      this.page(res, result.rows, Number(page), Number(pageSize), result.count);
    } catch (err) {
      next(err);
    }
  };

  pending = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 20 } = req.query;
      const result = await commentService.getPending(
        Number(page),
        Number(pageSize)
      );
      this.page(res, result.rows, Number(page), Number(pageSize), result.count);
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = req.ip || "0.0.0.0";
      const userAgent = req.headers["user-agent"] || "";
      const comment = await commentService.create(
        req.body,
        req.user?.id,
        ip,
        userAgent
      );
      this.created(res, comment, "评论成功");
    } catch (err) {
      next(err);
    }
  };

  reply = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const ip = req.ip || "0.0.0.0";
      const userAgent = req.headers["user-agent"] || "";
      const comment = await commentService.reply(
        BigInt(id),
        req.body,
        req.user?.id,
        ip,
        userAgent
      );
      this.created(res, comment, "回复成功");
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const comment = await commentService.update(BigInt(id), req.body);
      this.ok(res, comment, "更新成功");
    } catch (err) {
      next(err);
    }
  };

  approve = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      await commentService.approve(BigInt(id));
      this.ok(res, null, "审核通过");
    } catch (err) {
      next(err);
    }
  };

  reject = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      await commentService.reject(BigInt(id));
      this.ok(res, null, "已拒绝");
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      await commentService.delete(BigInt(id));
      this.ok(res, null, "删除成功");
    } catch (err) {
      next(err);
    }
  };

  stats = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await commentService.getStats();
      this.ok(res, data);
    } catch (err) {
      next(err);
    }
  };
}

export const commentController = new CommentController();

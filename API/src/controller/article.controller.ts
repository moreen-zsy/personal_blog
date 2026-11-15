import { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import { BaseController } from "./base.js";
import { articleService } from "../services/article.service.js";

/** 浏览去重用的访客标识：登录用户按 uid，匿名按 IP + UA */
const visitorKey = (req: Request) => {
  if (req.user) return `u:${req.user.id}`;
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const ua = req.headers["user-agent"] || "";
  return `a:${crypto.createHash("sha1").update(`${ip}|${ua}`).digest("hex").slice(0, 16)}`;
};

class ArticleController extends BaseController {
  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 10, ...query } = req.query as any;
      // 普通用户只能查看自己的草稿/回收站；管理员可按 authorId 查看所有人
      if (req.user!.role !== 0) {
        query.authorId = req.user!.id;
      }
      const result = await articleService.getList(
        query,
        Number(page),
        Number(pageSize),
        req.user?.id
      );
      this.page(res, result.rows, Number(page), Number(pageSize), result.count);
    } catch (err) {
      next(err);
    }
  };

  publishedList = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = (req.valid?.query ?? req.query) as any;
      const { page = 1, pageSize = 10, ...filters } = query;
      const result = await articleService.getPublishedList(
        filters,
        Number(page),
        Number(pageSize),
        req.user?.id
      );
      this.page(res, result.rows, Number(page), Number(pageSize), result.count);
    } catch (err) {
      next(err);
    }
  };

  detail = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params as { id: string };
      if (!id || !/^-?\d+$/.test(id)) {
        return this.fail(res, 400, "ID 必须是整数");
      }
      const article = await articleService.getById(
        BigInt(id as string),
        req.user?.id,
        req.user?.role
      );
      this.ok(res, article);
    } catch (err) {
      next(err);
    }
  };

  detailBySlug = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { slug } = req.params;
      const article = await articleService.getBySlug(
        slug as string,
        req.user?.id
      );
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
      const article = await articleService.update(
        BigInt(id as string),
        req.body,
        { id: req.user!.id, role: req.user!.role }
      );
      this.ok(res, article, "更新成功");
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await articleService.delete(BigInt(id as string), {
        id: req.user!.id,
        role: req.user!.role,
      });
      this.ok(res, null, "删除成功");
    } catch (err) {
      next(err);
    }
  };

  restore = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await articleService.restore(BigInt(id as string), {
        id: req.user!.id,
        role: req.user!.role,
      });
      this.ok(res, null, "恢复成功");
    } catch (err) {
      next(err);
    }
  };

  forceDelete = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      await articleService.forceDelete(BigInt(id as string));
      this.ok(res, null, "彻底删除成功");
    } catch (err) {
      next(err);
    }
  };

  like = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const result = await articleService.like(
        BigInt(id as string),
        req.user!.id
      );
      this.ok(res, result, "点赞成功");
    } catch (err) {
      next(err);
    }
  };

  unlike = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const result = await articleService.unlike(
        BigInt(id as string),
        req.user!.id
      );
      this.ok(res, result, "已取消点赞");
    } catch (err) {
      next(err);
    }
  };

  favorite = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const result = await articleService.favorite(
        BigInt(id as string),
        req.user!.id
      );
      this.ok(res, result, "收藏成功");
    } catch (err) {
      next(err);
    }
  };

  unfavorite = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const result = await articleService.unfavorite(
        BigInt(id as string),
        req.user!.id
      );
      this.ok(res, result, "已取消收藏");
    } catch (err) {
      next(err);
    }
  };

  view = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const result = await articleService.recordView(
        BigInt(id as string),
        visitorKey(req)
      );
      this.ok(res, result, "success");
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

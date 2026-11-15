import crypto from "crypto";
import type { NextFunction, Request, Response } from "express";
import { BaseController } from "./base.js";
import { bookService } from "../services/book.service.js";
import { bookUploadService } from "../services/bookUpload.service.js";
import { refreshBookCategoryCounts } from "../services/bookCategory.service.js";

/** 浏览去重用的访客标识：登录用户按 uid，匿名按 IP + UA */
const visitorKey = (req: Request) => {
  if (req.user) return `u:${req.user.id}`;
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const ua = req.headers["user-agent"] || "";
  return `a:${crypto.createHash("sha1").update(`${ip}|${ua}`).digest("hex").slice(0, 16)}`;
};

const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
});

class BookController extends BaseController {
  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = (req.valid?.query ?? req.query) as any;
      const { page = 1, pageSize = 20, ...filters } = query;
      const result = await bookService.getList(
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

  mine = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = (req.valid?.query ?? req.query) as any;
      const { page = 1, pageSize = 15, ...filters } = query;
      const result = await bookService.getMine(
        req.user!.id,
        filters,
        Number(page),
        Number(pageSize)
      );
      this.page(res, result.rows, Number(page), Number(pageSize), result.count);
    } catch (err) {
      next(err);
    }
  };

  adminList = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = (req.valid?.query ?? req.query) as any;
      const { page = 1, pageSize = 15, ...filters } = query;
      const result = await bookService.getAdminList(
        filters,
        Number(page),
        Number(pageSize),
        req.user!.id
      );
      this.page(res, result.rows, Number(page), Number(pageSize), result.count);
    } catch (err) {
      next(err);
    }
  };

  shelf = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = (req.valid?.query ?? req.query) as any;
      const { page = 1, pageSize = 20, ...filters } = query;
      const result = await bookService.getShelf(
        req.user!.id,
        filters,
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
      const id = req.valid?.params?.id ?? BigInt(String(req.params.id));
      const book = await bookService.getDetail(
        id,
        req.user ? { id: req.user.id, role: req.user.role } : undefined
      );
      this.ok(res, book);
    } catch (err) {
      next(err);
    }
  };

  detailBySlug = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { slug } = req.valid?.params ?? req.params;
      const book = await bookService.getBySlug(
        String(slug),
        req.user ? { id: req.user.id, role: req.user.role } : undefined
      );
      this.ok(res, book);
    } catch (err) {
      next(err);
    }
  };

  chapter = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const params = req.valid?.params ?? req.params;
      const data = await bookService.getChapter(
        params.id,
        params.chapterId,
        req.user ? { id: req.user.id, role: req.user.role } : undefined
      );
      this.ok(res, data);
    } catch (err) {
      next(err);
    }
  };

  upload = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const files = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
      const zip = files.bookZip?.[0];
      const folderFiles = files.files ?? [];
      const paths = (req as any).bookUploadPaths as string[] | undefined;

      const result = await bookUploadService.upload({
        ownerId: req.user!.id,
        title: req.body.title,
        author: req.body.author,
        summary: req.body.summary,
        coverColor: req.body.coverColor,
        categoryId: req.body.categoryId,
        readingStatus: req.body.readingStatus,
        zipPath: zip?.path,
        files: folderFiles.map((file) => ({
          path: file.path,
          originalname: file.originalname,
        })),
        paths,
      });
      await refreshBookCategoryCounts();
      this.created(res, result, "上传成功");
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.valid?.params?.id ?? BigInt(String(req.params.id));
      const book = await bookService.update(id, req.body, actorOf(req));
      this.ok(res, book, "更新成功");
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.valid?.params?.id ?? BigInt(String(req.params.id));
      await bookService.delete(id, actorOf(req));
      this.ok(res, null, "已移入回收站");
    } catch (err) {
      next(err);
    }
  };

  restore = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.valid?.params?.id ?? BigInt(String(req.params.id));
      await bookService.restore(id, actorOf(req));
      this.ok(res, null, "恢复成功");
    } catch (err) {
      next(err);
    }
  };

  forceDelete = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.valid?.params?.id ?? BigInt(String(req.params.id));
      await bookService.forceDelete(id, actorOf(req));
      this.ok(res, null, "彻底删除成功");
    } catch (err) {
      next(err);
    }
  };

  setShelf = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.valid?.params?.id ?? BigInt(String(req.params.id));
      const row = await bookService.setShelf(req.user!.id, id, req.body);
      this.ok(res, row, "已更新书架");
    } catch (err) {
      next(err);
    }
  };

  removeShelf = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.valid?.params?.id ?? BigInt(String(req.params.id));
      await bookService.removeShelf(req.user!.id, id);
      this.ok(res, null, "已移出书架");
    } catch (err) {
      next(err);
    }
  };

  like = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.valid?.params?.id ?? BigInt(String(req.params.id));
      const result = await bookService.like(id, req.user!.id);
      this.ok(res, result, "点赞成功");
    } catch (err) {
      next(err);
    }
  };

  unlike = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.valid?.params?.id ?? BigInt(String(req.params.id));
      const result = await bookService.unlike(id, req.user!.id);
      this.ok(res, result, "已取消点赞");
    } catch (err) {
      next(err);
    }
  };

  favorite = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.valid?.params?.id ?? BigInt(String(req.params.id));
      const result = await bookService.favorite(id, req.user!.id);
      this.ok(res, result, "收藏成功");
    } catch (err) {
      next(err);
    }
  };

  unfavorite = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.valid?.params?.id ?? BigInt(String(req.params.id));
      const result = await bookService.unfavorite(id, req.user!.id);
      this.ok(res, result, "已取消收藏");
    } catch (err) {
      next(err);
    }
  };

  view = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.valid?.params?.id ?? BigInt(String(req.params.id));
      const result = await bookService.recordView(id, visitorKey(req));
      this.ok(res, result, "success");
    } catch (err) {
      next(err);
    }
  };
}

export const bookController = new BookController();

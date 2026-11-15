import { Request, Response, NextFunction } from "express";
import { BaseController } from "./base.js";
import { linkService } from "../services/link.service.js";

class LinkController extends BaseController {
  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const links = await linkService.getList(req.query);
      this.ok(res, links);
    } catch (err) {
      next(err);
    }
  };

  enabled = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const links = await linkService.getEnabled();
      this.ok(res, links);
    } catch (err) {
      next(err);
    }
  };

  detail = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const link = await linkService.getById(BigInt(id));
      this.ok(res, link);
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const link = await linkService.create(req.body);
      this.created(res, link, "创建成功");
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const link = await linkService.update(BigInt(id), req.body);
      this.ok(res, link, "更新成功");
    } catch (err) {
      next(err);
    }
  };

  updateStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const { status } = req.body;
      await linkService.updateStatus(BigInt(id), Number(status));
      this.ok(res, null, "状态更新成功");
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      await linkService.delete(BigInt(id));
      this.ok(res, null, "删除成功");
    } catch (err) {
      next(err);
    }
  };
}

export const linkController = new LinkController();

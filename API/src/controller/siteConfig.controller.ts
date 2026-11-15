import { Request, Response, NextFunction } from "express";
import { BaseController } from "./base.js";
import { siteConfigService } from "../services/siteConfig.service.js";

class SiteConfigController extends BaseController {
  all = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const configs = await siteConfigService.getAll();
      this.ok(res, configs);
    } catch (err) {
      next(err);
    }
  };

  byKey = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = String(req.params.key);
      const value = await siteConfigService.getByKey(key);
      this.ok(res, value);
    } catch (err) {
      next(err);
    }
  };

  siteInfo = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const info = await siteConfigService.getSiteInfo();
      this.ok(res, info);
    } catch (err) {
      next(err);
    }
  };

  pageSize = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const sizes = await siteConfigService.getPageSize();
      this.ok(res, sizes);
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = String(req.params.key);
      await siteConfigService.update(key, req.body);
      this.ok(res, null, "更新成功");
    } catch (err) {
      next(err);
    }
  };

  upsert = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = String(req.params.key);
      const { value, description } = req.body;
      const config = await siteConfigService.upsert(key, value, description);
      this.ok(res, config, "保存成功");
    } catch (err) {
      next(err);
    }
  };

  batchUpdate = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await siteConfigService.batchUpdate(req.body);
      this.ok(res, null, "批量更新成功");
    } catch (err) {
      next(err);
    }
  };
}

export const siteConfigController = new SiteConfigController();

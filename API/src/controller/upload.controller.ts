import { Request, Response, NextFunction } from "express";
import { BaseController } from "./base.js";
import { uploadService } from "../services/upload.service.js";

class UploadController extends BaseController {
  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, pageSize = 20, ...query } = req.query;
      const result = await uploadService.getList(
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
      const upload = await uploadService.getById(BigInt(id));
      this.ok(res, upload);
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const upload = await uploadService.create(req.body);
      this.created(res, upload, "上传成功");
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      await uploadService.delete(BigInt(id));
      this.ok(res, null, "删除成功");
    } catch (err) {
      next(err);
    }
  };

  removeBatch = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { ids } = req.body;
      await uploadService.deleteBatch(ids);
      this.ok(res, null, "批量删除成功");
    } catch (err) {
      next(err);
    }
  };
}

export const uploadController = new UploadController();

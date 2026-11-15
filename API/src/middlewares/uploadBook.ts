import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";

const TMP_DIR = path.join(process.cwd(), "uploads", "tmp");

const ensureTmpDir = () => {
  fs.mkdirSync(TMP_DIR, { recursive: true });
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureTmpDir();
    cb(null, TMP_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).slice(0, 20);
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  },
});

/**
 * 书籍上传：支持
 *  - bookZip: 单个 zip 压缩包
 *  - files[]: 浏览器选择的 md 文件夹（配合 paths[] 保留相对路径）
 */
const parser = multer({
  storage,
  limits: {
    fileSize: 200 * 1024 * 1024,
    files: 2000,
    fieldSize: 5 * 1024 * 1024,
  },
}).fields([
  { name: "bookZip", maxCount: 1 },
  { name: "files", maxCount: 2000 },
]);

/** 解析浏览器提交的相对路径列表（数组或 JSON 字符串） */
export const parseUploadPaths = (raw: any): string[] | undefined => {
  if (raw === undefined || raw === null || raw === "") return undefined;
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      // 单个路径字符串
    }
    return [raw];
  }
  return undefined;
};

/** 请求结束（无论成功失败）后清理临时上传文件 */
const cleanup = (req: Request) => {
  const files = req.files as
    | Record<string, Express.Multer.File[]>
    | Express.Multer.File[]
    | undefined;
  if (!files) return;
  const list = Array.isArray(files) ? files : Object.values(files).flat();
  for (const file of list) {
    try {
      fs.rmSync(file.path, { force: true });
    } catch {
      // 清理失败不阻断响应
    }
  }
};

export const uploadBookFiles = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  parser(req, res, (err: any) => {
    // 记录相对路径：必须在 validate 之前取，因为校验会剥离未知字段
    (req as any).bookUploadPaths = parseUploadPaths(req.body?.paths);

    res.once("finish", () => cleanup(req));
    res.once("close", () => cleanup(req));

    if (!err) return next();

    if (err instanceof multer.MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "单个文件过大（上限 200MB）"
          : err.code === "LIMIT_FILE_COUNT"
            ? "文件数量过多（上限 2000 个）"
            : `上传失败：${err.message}`;
      res.status(400).json({ code: 400, message });
      return;
    }
    res.status(400).json({ code: 400, message: err.message || "上传失败" });
  });
};

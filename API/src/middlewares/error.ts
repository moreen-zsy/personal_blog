import { Request, Response, NextFunction } from "express";
import createHttpError from "http-errors";
import logger from "../utils/logger.js";

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (createHttpError.isHttpError(err)) {
    return res.status(err.status).json({
      code: err.status,
      message: err.message,
      errorCode: (err as any).code,
    });
  }

  logger.error("Unhandled error:", err);
  res.status(500).json({
    code: 500,
    message: "服务器内部错误",
  });
};

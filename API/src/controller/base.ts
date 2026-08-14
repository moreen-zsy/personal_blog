import { Response } from "express";

interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data?: T;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
  };
}
/**
 *
 */
export class BaseController {
  protected ok<T>(res: Response, data: T, message = "success") {
    const response: ApiResponse<T> = { code: 0, message, data };
    res.json(response);
  }
  //
  protected page<T>(
    res: Response,
    list: T[],
    page: number,
    pageSize: number,
    total: number
  ) {
    const response: ApiResponse<T[]> = {
      code: 0,
      message: "success",
      data: list,
      pagination: { page, pageSize, total },
    };
    res.json(response);
  }

  protected fail(res: Response, code: number, message: string) {
    const response: ApiResponse = { code, message };
    res.status(code).json(response);
  }

  protected created<T>(res: Response, data: T, message = "创建成功") {
    const response: ApiResponse<T> = { code: 0, message, data };
    res.status(201).json(response);
  }

  protected noContent(res: Response, message = "删除成功") {
    const response: ApiResponse = { code: 0, message };
    res.status(204).json(response);
  }
}

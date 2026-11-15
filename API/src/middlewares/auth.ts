import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";
import { ROLE } from "../config/constants.js";

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("缺少 JWT_SECRET 环境变量，服务无法启动");
}

// 扩展 Express 类型，添加 user 属性
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        username: string;
        role: number;
      };
    }
  }
}

// 认证中间件
export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ code: 401, message: "请先登录" });
    return;
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role,
    };
    next();
  } catch (error) {
    res.status(401).json({ code: 401, message: "登录已过期" });
  }
};

// 仅管理员可访问
export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (req.user?.role !== ROLE.ADMIN) {
    res.status(403).json({ code: 403, message: "需要管理员权限" });
    return;
  }
  next();
};

// 指定角色可访问
export const requireRole = (...roles: number[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ code: 403, message: "权限不足" });
      return;
    }
    next();
  };
};

// 可选认证（登录用户有用户信息，未登录也能访问）
export const optionalAuth = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      req.user = {
        id: decoded.id,
        username: decoded.username,
        role: decoded.role,
      };
    } catch {
      // token 无效但不阻止请求
    }
  }
  next();
};

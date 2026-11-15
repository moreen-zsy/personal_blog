import { Router } from "express";
import { bookController } from "../controller/book.controller.js";
import { authenticate, optionalAuth, requireAdmin } from "../middlewares/auth.js";
import { cacheResponse, clearCache } from "../middlewares/cache.js";
import { validate } from "../middlewares/validate.js";
import { uploadBookFiles } from "../middlewares/uploadBook.js";
import {
  bookIdParamSchema,
  bookChapterParamSchema,
  bookSlugParamSchema,
  bookListQuerySchema,
  bookManageQuerySchema,
  shelfQuerySchema,
  uploadBookSchema,
  updateBookSchema,
  setShelfSchema,
} from "@blog/shared/schema/book";

/** 登录用户需要读取自己的点赞/收藏/书架状态，跳过公共缓存 */
const skipCacheForUser = (req: any) => Boolean(req.user);

/** 书籍内容变化会影响列表与详情，统一按前缀失效 */
const BOOK_CACHE = ["api:GET:/api/books*"];

const router = Router();

// ============ 公开只读 ============

router.get(
  "/",
  optionalAuth,
  validate({ query: bookListQuerySchema }),
  cacheResponse(60, undefined, { skip: skipCacheForUser }),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '公开书籍列表（支持关键词/排序/分页）'
    bookController.list(req, res, next);
  }
);

router.get(
  "/mine",
  authenticate,
  validate({ query: bookManageQuerySchema }),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '我的书籍（含草稿/回收站）'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.mine(req, res, next);
  }
);

router.get(
  "/admin",
  authenticate,
  requireAdmin,
  validate({ query: bookManageQuerySchema }),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '管理员书籍列表（全部用户/状态）'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.adminList(req, res, next);
  }
);

router.get(
  "/shelf",
  authenticate,
  validate({ query: shelfQuerySchema }),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '我的书架（我上传/收藏/标记过状态的书籍）'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.shelf(req, res, next);
  }
);

router.get(
  "/slug/:slug",
  optionalAuth,
  validate({ params: bookSlugParamSchema }),
  cacheResponse(60, undefined, { skip: skipCacheForUser }),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '通过 slug 获取书籍详情与目录'
    bookController.detailBySlug(req, res, next);
  }
);

router.get(
  "/:id/chapters/:chapterId",
  optionalAuth,
  validate({ params: bookChapterParamSchema }),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '获取章节正文与上一章/下一章'
    bookController.chapter(req, res, next);
  }
);

router.get(
  "/:id",
  optionalAuth,
  validate({ params: bookIdParamSchema }),
  cacheResponse(60, undefined, { skip: skipCacheForUser }),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '通过 ID 获取书籍详情与目录'
    bookController.detail(req, res, next);
  }
);

// ============ 上传 / 维护 ============

router.post(
  "/upload",
  authenticate,
  uploadBookFiles,
  validate({ body: uploadBookSchema }),
  clearCache(BOOK_CACHE),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '上传 md 文件夹或 zip，解析为书籍/卷/章'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.upload(req, res, next);
  }
);

router.put(
  "/:id",
  authenticate,
  validate({ params: bookIdParamSchema, body: updateBookSchema }),
  clearCache(BOOK_CACHE),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '更新书籍元信息（标题/作者/简介/封面色）'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.update(req, res, next);
  }
);

router.delete(
  "/:id",
  authenticate,
  validate({ params: bookIdParamSchema }),
  clearCache(BOOK_CACHE),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '移入回收站'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.remove(req, res, next);
  }
);

router.post(
  "/:id/restore",
  authenticate,
  validate({ params: bookIdParamSchema }),
  clearCache(BOOK_CACHE),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '从回收站恢复'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.restore(req, res, next);
  }
);

router.delete(
  "/:id/force",
  authenticate,
  validate({ params: bookIdParamSchema }),
  clearCache(BOOK_CACHE),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '彻底删除书籍及资源文件'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.forceDelete(req, res, next);
  }
);

// ============ 我的书架 ============

router.put(
  "/:id/shelf",
  authenticate,
  validate({ params: bookIdParamSchema, body: setShelfSchema }),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '设置阅读状态/评分'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.setShelf(req, res, next);
  }
);

router.delete(
  "/:id/shelf",
  authenticate,
  validate({ params: bookIdParamSchema }),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '移出我的书架（不影响收藏/点赞）'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.removeShelf(req, res, next);
  }
);

// ============ 互动 ============

router.post(
  "/:id/like",
  authenticate,
  validate({ params: bookIdParamSchema }),
  clearCache(BOOK_CACHE),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '点赞书籍（幂等）'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.like(req, res, next);
  }
);

router.delete(
  "/:id/like",
  authenticate,
  validate({ params: bookIdParamSchema }),
  clearCache(BOOK_CACHE),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '取消点赞'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.unlike(req, res, next);
  }
);

router.post(
  "/:id/favorite",
  authenticate,
  validate({ params: bookIdParamSchema }),
  clearCache(BOOK_CACHE),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '收藏书籍（幂等）'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.favorite(req, res, next);
  }
);

router.delete(
  "/:id/favorite",
  authenticate,
  validate({ params: bookIdParamSchema }),
  clearCache(BOOK_CACHE),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '取消收藏'
    // #swagger.security = [{ "bearerAuth": [] }]
    bookController.unfavorite(req, res, next);
  }
);

router.post(
  "/:id/view",
  optionalAuth,
  validate({ params: bookIdParamSchema }),
  (req, res, next) => {
    // #swagger.tags = ['书籍']
    // #swagger.description = '记录浏览（同一访客 30 分钟只计一次）'
    bookController.view(req, res, next);
  }
);

export default router;

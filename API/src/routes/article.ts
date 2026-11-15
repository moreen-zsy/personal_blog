import { Router } from "express";
import { articleController } from "../controller/article.controller.js";
import { authenticate, optionalAuth, requireAdmin } from "../middlewares/auth.js";
import { cacheResponse, clearCache } from "../middlewares/cache.js";
import { validate } from "../middlewares/validate.js";
import {
    idParamSchema,
    slugParamSchema,
    articleListQuerySchema,
    publishedArticleQuerySchema,
    createArticleSchema,
    updateArticleSchema,
} from "@blog/shared/schema/article";

/** 登录用户需要读取自己的点赞/收藏状态，跳过公共缓存 */
const skipCacheForUser = (req: any) => Boolean(req.user);

const router = Router();

// ============ 公开只读路由：中间件响应级缓存（api:...） ============
// 列表/详情整页响应走中间件缓存，命中直接返回，配合写路由 clearCache 失效。
// 统一 key 前缀：api:GET:/api/articles/...

router.get(
    "/published",
    optionalAuth,
    validate({ query: publishedArticleQuerySchema }),
    cacheResponse(60, undefined, { skip: skipCacheForUser }),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '获取已发布文章列表（支持分类/标签/关键词/排序）'
        articleController.publishedList(req, res, next);
    }
);

router.get("/archive", cacheResponse(60), (req, res, next) => {
    // #swagger.tags = ['文章']
    // #swagger.description = '获取归档数据'
    articleController.archive(req, res, next);
});
//
router.get("/stats", cacheResponse(60), (req, res, next) => {
    // #swagger.tags = ['文章']
    // #swagger.description = '获取文章统计'
    articleController.stats(req, res, next);
});

router.get(
    "/slug/:slug",
    optionalAuth,
    validate({ params: slugParamSchema }),
    cacheResponse(60, (req) => `api:GET:/api/articles/slug:${req.params.slug}`, {
        skip: skipCacheForUser,
    }),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '通过 slug 获取文章详情'
        articleController.detailBySlug(req, res, next);
    }
);

router.get(
    "/:id",
    optionalAuth,
    validate({ params: idParamSchema }),
    cacheResponse(60, undefined, { skip: skipCacheForUser }),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '通过 ID 获取文章详情'
        articleController.detail(req, res, next);
    }
);

router.get(
    "/",
    authenticate,
    validate({ query: articleListQuerySchema }),
    cacheResponse(
        60,
        (req) =>
            `api:GET:/api/articles/user:${req.user?.id}:${req.originalUrl}`
    ),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '获取文章列表（含草稿/回收站）'
        // #swagger.security = [{ "bearerAuth": [] }]
        articleController.list(req, res, next);
    }
);

// ============ 写路由：精准失效 ============

// 聚合缓存 pattern（列表/归档/统计都受影响，因为内容变化会改变排序与统计）
const AGGREGATE = [
    "api:GET:/api/articles/published*",
    "api:GET:/api/articles/archive*",
    "api:GET:/api/articles/stats*",
    "api:GET:/api/articles/user*",
];
// 单篇文章详情 pattern（id + slug 两种访问方式）
const detailPatterns = (id: string): string[] => [
    `api:GET:/api/articles/${id}`,
    "api:GET:/api/articles/slug*",
];

router.post(
    "/",
    authenticate,
    validate({ body: createArticleSchema }),
    clearCache(AGGREGATE),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '创建文章'
        // #swagger.security = [{ "bearerAuth": [] }]
        // #swagger.parameters['body'] = {
        //   in: 'body',
        //   description: '文章信息',
        //   schema: { $ref: '#/definitions/CreateArticleDto' }
        // }
        articleController.create(req, res, next);
    }
);

router.put(
    "/:id",
    authenticate,
    validate({ params: idParamSchema, body: updateArticleSchema }),
    clearCache((req): string[] => [
        ...AGGREGATE,
        ...detailPatterns(String(req.params.id)),
    ]),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '更新文章'
        // #swagger.security = [{ "bearerAuth": [] }]
        articleController.update(req, res, next);
    }
);

router.delete(
    "/:id",
    authenticate,
    validate({ params: idParamSchema }),
    clearCache((req): string[] => [
        ...AGGREGATE,
        ...detailPatterns(String(req.params.id)),
    ]),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '删除文章（移至回收站）'
        // #swagger.security = [{ "bearerAuth": [] }]
        articleController.remove(req, res, next);
    }
);

router.post(
    "/:id/restore",
    authenticate,
    validate({ params: idParamSchema }),
    clearCache((req): string[] => [
        ...AGGREGATE,
        ...detailPatterns(String(req.params.id)),
    ]),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '恢复文章'
        // #swagger.security = [{ "bearerAuth": [] }]
        articleController.restore(req, res, next);
    }
);

router.delete(
    "/:id/force",
    authenticate,
    requireAdmin,
    validate({ params: idParamSchema }),
    clearCache((req): string[] => [
        ...AGGREGATE,
        ...detailPatterns(String(req.params.id)),
    ]),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '彻底删除文章（管理员）'
        // #swagger.security = [{ "bearerAuth": [] }]
        articleController.forceDelete(req, res, next);
    }
);

// ============ 互动：点赞 / 收藏 / 浏览（需登录） ============
// 点赞/收藏会改变列表排序依据，因此同时清理聚合缓存与详情缓存
const interactionPatterns = (req: any): string[] => [
    ...AGGREGATE,
    ...detailPatterns(String(req.params.id)),
];

router.post(
    "/:id/like",
    authenticate,
    validate({ params: idParamSchema }),
    clearCache(interactionPatterns),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '点赞文章（需登录，幂等）'
        // #swagger.security = [{ "bearerAuth": [] }]
        articleController.like(req, res, next);
    }
);

router.delete(
    "/:id/like",
    authenticate,
    validate({ params: idParamSchema }),
    clearCache(interactionPatterns),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '取消点赞文章'
        // #swagger.security = [{ "bearerAuth": [] }]
        articleController.unlike(req, res, next);
    }
);

router.post(
    "/:id/favorite",
    authenticate,
    validate({ params: idParamSchema }),
    clearCache(interactionPatterns),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '收藏文章（需登录，幂等）'
        // #swagger.security = [{ "bearerAuth": [] }]
        articleController.favorite(req, res, next);
    }
);

router.delete(
    "/:id/favorite",
    authenticate,
    validate({ params: idParamSchema }),
    clearCache(interactionPatterns),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '取消收藏文章'
        // #swagger.security = [{ "bearerAuth": [] }]
        articleController.unfavorite(req, res, next);
    }
);

router.post(
    "/:id/view",
    optionalAuth,
    validate({ params: idParamSchema }),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '记录文章浏览（30 分钟内同一访客只计一次）'
        articleController.view(req, res, next);
    }
);

export default router;

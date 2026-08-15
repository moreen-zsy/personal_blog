import { Router } from "express";
import { articleController } from "../controller/article.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.js";
import { cacheResponse, clearCache } from "../middlewares/cache.js";
import { validate } from "../middlewares/validate.js";
import {
    idParamSchema,
    slugParamSchema,
    paginationQuerySchema,
    articleListQuerySchema,
    createArticleSchema,
    updateArticleSchema,
} from "../router-schema/article.schema.js";

const router = Router();

// ============ 公开只读路由：中间件响应级缓存（api:...） ============
// 列表/详情整页响应走中间件缓存，命中直接返回，配合写路由 clearCache 失效。
// 统一 key 前缀：api:GET:/api/articles/...

router.get(
    "/published",
    validate({ query: paginationQuerySchema }),
    cacheResponse(60),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '获取已发布文章列表'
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
    validate({ params: slugParamSchema }),
    cacheResponse(60, (req) => `api:GET:/api/articles/slug:${req.params.slug}`),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '通过 slug 获取文章详情'
        articleController.detailBySlug(req, res, next);
    }
);

router.get(
    "/:id",
    validate({ params: idParamSchema }),
    cacheResponse(60),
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
    cacheResponse(60),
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

// 点赞只影响单篇文章的详情展示（列表点赞数通常不强一致），只清该篇详情
router.post(
    "/:id/like",
    validate({ params: idParamSchema }),
    clearCache((req): string[] => detailPatterns(String(req.params.id))),
    (req, res, next) => {
        // #swagger.tags = ['文章']
        // #swagger.description = '点赞文章'
        articleController.like(req, res, next);
    }
);

export default router;

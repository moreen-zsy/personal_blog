import { Router } from "express";
import { searchController } from "../controller/search.controller.js";
import { validate } from "../middlewares/validate.js";
import { searchQuerySchema } from "../router-schema/search.schema.js";

const router = Router();

// 综合文章全文搜索（公开）
router.get("/", validate({ query: searchQuerySchema }), (req, res, next) => {
    // #swagger.tags = ['搜索']
    // #swagger.description = '全文搜索文章（基于 Meilisearch），支持高亮与分页、按分类/推荐过滤、按字段排序'
    // #swagger.parameters['q'] = { in: 'query', description: '搜索关键词', required: true, type: 'string' }
    // #swagger.parameters['page'] = { in: 'query', description: '页码，默认 1', required: false, type: 'integer' }
    // #swagger.parameters['pageSize'] = { in: 'query', description: '每页数量，默认 10，最大 50', required: false, type: 'integer' }
    // #swagger.parameters['categoryId'] = { in: 'query', description: '按分类过滤', required: false, type: 'integer' }
    // #swagger.parameters['recommend'] = { in: 'query', description: '仅推荐，传 1', required: false, type: 'integer' }
    // #swagger.parameters['sort'] = { in: 'query', description: '排序：publishedAt:desc | publishedAt:asc | viewCount:desc | likeCount:desc | commentCount:desc', required: false, type: 'string' }
    searchController.articles(req, res, next);
});

export default router;

import { Injectable } from "@nestjs/common";
import { articleService } from "../../services/article.service.js";

/** 文章服务（Nest 包装，逻辑见迁移自 API/ 的 services/article.service.ts） */
@Injectable()
export class ArticleService {
    readonly getList = articleService.getList;
    readonly getPublishedList = articleService.getPublishedList;
    readonly getById = articleService.getById;
    readonly getBySlug = articleService.getBySlug;
    readonly create = articleService.create;
    readonly update = articleService.update;
    readonly delete = articleService.delete;
    readonly restore = articleService.restore;
    readonly forceDelete = articleService.forceDelete;
    readonly like = articleService.like;
    readonly getArchive = articleService.getArchive;
    readonly getStats = articleService.getStats;
}

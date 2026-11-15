import { Injectable } from "@nestjs/common";
import { categoryService } from "../../services/category.service.js";

/** 分类服务（Nest 包装，逻辑见迁移自 API/ 的 services/category.service.ts） */
@Injectable()
export class CategoryService {
    readonly getList = categoryService.getList;
    readonly getTree = categoryService.getTree;
    readonly getWithArticleCount = categoryService.getWithArticleCount;
    readonly getById = categoryService.getById;
    readonly getBySlug = categoryService.getBySlug;
    readonly create = categoryService.create;
    readonly update = categoryService.update;
    readonly delete = categoryService.delete;
}

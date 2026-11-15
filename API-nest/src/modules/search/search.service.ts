import { Injectable } from "@nestjs/common";
import { searchArticles } from "../../services/search.service.js";

/** 搜索服务（Nest 包装，逻辑见迁移自 API/ 的 services/search.service.ts） */
@Injectable()
export class SearchService {
    readonly searchArticles = searchArticles;
}

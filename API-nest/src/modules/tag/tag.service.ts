import { Injectable } from "@nestjs/common";
import { tagService } from "../../services/tag.service.js";

/** 标签服务（Nest 包装，逻辑见迁移自 API/ 的 services/tag.service.ts） */
@Injectable()
export class TagService {
    readonly getList = tagService.getList;
    readonly getCloud = tagService.getCloud;
    readonly getById = tagService.getById;
    readonly getBySlug = tagService.getBySlug;
    readonly create = tagService.create;
    readonly update = tagService.update;
    readonly delete = tagService.delete;
}

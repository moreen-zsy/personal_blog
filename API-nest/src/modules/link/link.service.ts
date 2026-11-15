import { Injectable } from "@nestjs/common";
import { linkService } from "../../services/link.service.js";

/** 友链服务（Nest 包装，逻辑见迁移自 API/ 的 services/link.service.ts） */
@Injectable()
export class LinkService {
    readonly getList = linkService.getList;
    readonly getEnabled = linkService.getEnabled;
    readonly getById = linkService.getById;
    readonly create = linkService.create;
    readonly update = linkService.update;
    readonly updateStatus = linkService.updateStatus;
    readonly delete = linkService.delete;
}

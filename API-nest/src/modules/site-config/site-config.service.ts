import { Injectable } from "@nestjs/common";
import { siteConfigService } from "../../services/siteConfig.service.js";

/** 站点配置服务（Nest 包装，逻辑见迁移自 API/ 的 services/siteConfig.service.ts） */
@Injectable()
export class SiteConfigService {
    readonly getAll = siteConfigService.getAll;
    readonly getByKey = siteConfigService.getByKey;
    readonly getSiteInfo = siteConfigService.getSiteInfo;
    readonly getPageSize = siteConfigService.getPageSize;
    readonly update = siteConfigService.update;
    readonly upsert = siteConfigService.upsert;
    readonly batchUpdate = siteConfigService.batchUpdate;
}

import { Injectable } from "@nestjs/common";
import { uploadService } from "../../services/upload.service.js";

/** 上传服务（Nest 包装，逻辑见迁移自 API/ 的 services/upload.service.ts） */
@Injectable()
export class UploadService {
    readonly getList = uploadService.getList;
    readonly getById = uploadService.getById;
    readonly create = uploadService.create;
    readonly delete = uploadService.delete;
    readonly deleteBatch = uploadService.deleteBatch;
}

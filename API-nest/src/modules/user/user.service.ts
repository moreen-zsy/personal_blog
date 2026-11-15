import { Injectable } from "@nestjs/common";
import { userService } from "../../services/user.service.js";

/** 用户服务（Nest 包装，逻辑见迁移自 API/ 的 services/user.service.ts） */
@Injectable()
export class UserService {
    readonly getList = userService.getList;
    readonly getById = userService.getById;
    readonly create = userService.create;
    readonly update = userService.update;
    readonly updateStatus = userService.updateStatus;
    readonly updateRole = userService.updateRole;
    readonly delete = userService.delete;
}

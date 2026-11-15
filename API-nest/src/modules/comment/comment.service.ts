import { Injectable } from "@nestjs/common";
import { commentService } from "../../services/comment.service.js";

/** 评论服务（Nest 包装，逻辑见迁移自 API/ 的 services/comment.service.ts） */
@Injectable()
export class CommentService {
    readonly getList = commentService.getList;
    readonly getByArticle = commentService.getByArticle;
    readonly getPending = commentService.getPending;
    readonly create = commentService.create;
    readonly reply = commentService.reply;
    readonly update = commentService.update;
    readonly approve = commentService.approve;
    readonly reject = commentService.reject;
    readonly delete = commentService.delete;
    readonly getStats = commentService.getStats;
}

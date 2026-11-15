import { mailService } from "../../services/mail.service.js";
import { sendBatchMailSchema } from "@blog/shared/schema/mail";
import { adminProcedure, router } from "../trpc.js";

export const mailRouter = router({
    /** 批量发送邮件（管理员） */
    send: adminProcedure
        .input(sendBatchMailSchema)
        .mutation(({ input }) => mailService.sendBatch(input)),
});

import { authService } from "../../services/auth.service.js";
import {
    changePasswordSchema,
    loginSchema,
    registerSchema,
    sendCodeSchema,
} from "@blog/shared/schema/auth";
import { protectedProcedure, publicProcedure, router } from "../trpc.js";

export const authRouter = router({
    /** 用户登录 */
    login: publicProcedure
        .input(loginSchema)
        .mutation(({ input, ctx }) => authService.login(input, ctx.ip)),

    /** 发送邮箱验证码（注册/找回密码/登录） */
    sendCode: publicProcedure
        .input(sendCodeSchema)
        .mutation(async ({ input }) => {
            await authService.sendCode(input);
            return { message: "验证码已发送" };
        }),

    /** 用户注册（需邮箱验证码） */
    register: publicProcedure
        .input(registerSchema)
        .mutation(({ input }) => authService.register(input)),

    /** 获取当前登录用户信息 */
    me: protectedProcedure.query(({ ctx }) =>
        authService.getCurrentUser(ctx.user.id)
    ),

    /** 修改当前用户密码 */
    changePassword: protectedProcedure
        .input(changePasswordSchema)
        .mutation(async ({ input, ctx }) => {
            await authService.changePassword(ctx.user.id, input);
            return { message: "密码修改成功" };
        }),
});

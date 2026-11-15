import { userService } from "../../services/user.service.js";
import {
    createUserSchema,
    userListQuerySchema,
} from "@blog/shared/schema/user";
import { adminProcedure, protectedProcedure, router } from "../trpc.js";
import {
    idInput,
    userRoleInput,
    userStatusInput,
    userUpdateInput,
} from "../schemas.js";
import { paginated } from "../response.js";

export const userRouter = router({
    /** 用户列表（管理员） */
    list: adminProcedure
        .input(userListQuerySchema)
        .query(({ input }) => {
            const { page, pageSize, ...query } = input;
            return userService
                .getList(query, page, pageSize)
                .then((r) => paginated(r.rows, page, pageSize, r.count));
        }),

    /** 用户详情（需登录） */
    byId: protectedProcedure
        .input(idInput)
        .query(({ input }) => userService.getById(BigInt(input.id))),

    /** 创建用户（管理员） */
    create: adminProcedure
        .input(createUserSchema)
        .mutation(({ input }) => userService.create(input)),

    /** 更新用户资料（需登录） */
    update: protectedProcedure
        .input(userUpdateInput)
        .mutation(({ input }) => {
            const { id, ...dto } = input;
            return userService.update(BigInt(id), dto);
        }),

    /** 更新用户状态（管理员） */
    updateStatus: adminProcedure
        .input(userStatusInput)
        .mutation(async ({ input }) => {
            await userService.updateStatus(BigInt(input.id), input.status);
            return { message: "状态更新成功" };
        }),

    /** 更新用户角色（管理员） */
    updateRole: adminProcedure
        .input(userRoleInput)
        .mutation(async ({ input }) => {
            await userService.updateRole(BigInt(input.id), input.role);
            return { message: "角色更新成功" };
        }),

    /** 删除用户（管理员） */
    remove: adminProcedure
        .input(idInput)
        .mutation(async ({ input }) => {
            await userService.delete(BigInt(input.id));
            return { message: "删除成功" };
        }),
});

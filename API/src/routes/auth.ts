import { Router } from "express";
import { authController } from "../controller/auth.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
    loginSchema,
    registerSchema,
    sendCodeSchema,
    changePasswordSchema,
} from "../router-schema/auth.schema.js";

const router = Router();

router.post("/login", validate({ body: loginSchema }), (req, res, next) => {
    // #swagger.tags = ['认证']
    // #swagger.description = '用户登录'
    // #swagger.parameters['body'] = {
    //   in: 'body',
    //   description: '登录信息',
    //   schema: { $ref: '#/definitions/LoginDto' }
    // }
    authController.login(req, res, next);
});

router.post(
    "/send-code",
    validate({ body: sendCodeSchema }),
    (req, res, next) => {
        // #swagger.tags = ['认证']
        // #swagger.description = '发送邮箱验证码（注册/找回密码/登录）'
        // #swagger.parameters['body'] = {
        //   in: 'body',
        //   description: '发送验证码',
        //   schema: { type: 'object', properties: { email: { type: 'string' }, type: { type: 'string' } } }
        // }
        authController.sendCode(req, res, next);
    }
);

router.post(
    "/register",
    validate({ body: registerSchema }),
    (req, res, next) => {
        // #swagger.tags = ['认证']
        // #swagger.description = '用户注册（需邮箱验证码）'
        // #swagger.parameters['body'] = {
        //   in: 'body',
        //   description: '注册信息',
        //   schema: { $ref: '#/definitions/RegisterDto' }
        // }
        authController.register(req, res, next);
    }
);

router.get("/me", authenticate, (req, res, next) => {
    // #swagger.tags = ['认证']
    // #swagger.description = '获取当前用户信息'
    // #swagger.security = [{ "bearerAuth": [] }]
    authController.me(req, res, next);
});

router.put(
    "/change-password",
    authenticate,
    validate({ body: changePasswordSchema }),
    (req, res, next) => {
        // #swagger.tags = ['认证']
        // #swagger.description = '修改密码'
        // #swagger.security = [{ "bearerAuth": [] }]
        authController.changePassword(req, res, next);
    }
);

export default router;

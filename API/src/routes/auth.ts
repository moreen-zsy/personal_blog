import { Router } from "express";
import { authController } from "../controller/auth.controller.js";
import { authenticate } from "../middlewares/auth.js";

const router = Router();

router.post("/login", (req, res, next) => {
  // #swagger.tags = ['认证']
  // #swagger.description = '用户登录'
  // #swagger.parameters['body'] = {
  //   in: 'body',
  //   description: '登录信息',
  //   schema: { $ref: '#/definitions/LoginDto' }
  // }
  authController.login(req, res, next);
});

router.post("/register", (req, res, next) => {
  // #swagger.tags = ['认证']
  // #swagger.description = '用户注册'
  // #swagger.parameters['body'] = {
  //   in: 'body',
  //   description: '注册信息',
  //   schema: { $ref: '#/definitions/RegisterDto' }
  // }
  authController.register(req, res, next);
});

router.get("/me", authenticate, (req, res, next) => {
  // #swagger.tags = ['认证']
  // #swagger.description = '获取当前用户信息'
  // #swagger.security = [{ "bearerAuth": [] }]
  authController.me(req, res, next);
});

router.put("/change-password", authenticate, (req, res, next) => {
  // #swagger.tags = ['认证']
  // #swagger.description = '修改密码'
  // #swagger.security = [{ "bearerAuth": [] }]
  authController.changePassword(req, res, next);
});

export default router;

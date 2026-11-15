import { applyDecorators, HttpStatus } from "@nestjs/common";
import {
  ApiExtraModels,
  ApiParam,
  ApiResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiBadRequestResponse,
  SchemaObject,
} from "@nestjs/swagger";
import { z } from "zod";

/** Swagger 里的 JSON Schema 片段（对象的 properties 需带 description/example） */
export type JsonSchema = SchemaObject & {
  properties?: Record<string, JsonSchema>;
};

/** 取对象 schema 的字段定义（用于 ApiQuery 复用） */
const fieldsOf = (schema: JsonSchema): Record<string, JsonSchema> => schema.properties ?? {};

/**
 * 把 zod schema 转成 Swagger 可消费的 JSON Schema
 *
 * Swagger UI 的「示例值」优先取 description、其次 type/example，
 * 因此这里在转 JSON Schema 之后补一层字段说明（zod 的 describe 也会透传为 description）。
 *
 * @example toSwaggerSchema(paginationQuerySchema)
 * @example toSwaggerSchema(createArticleSchema, { title: "文章标题" })
 */
export function toSwaggerSchema(schema: z.ZodType | JsonSchema, descriptions: Record<string, string> = {}): JsonSchema {
  const json = (
    schema instanceof z.ZodType
      ? (z.toJSONSchema(schema, {
          io: "input",
          unrepresentable: "any",
          override: ({ zodSchema, jsonSchema }) => {
            // zod 的 .describe() 透传为 JSON Schema 描述
            const description = (zodSchema as { description?: string }).description;
            if (description && !jsonSchema.description) {
              jsonSchema.description = description;
            }
          },
        }) as JsonSchema)
      : schema
  ) as JsonSchema;

  if (Object.keys(descriptions).length > 0) {
    for (const [field, description] of Object.entries(descriptions)) {
      const prop = fieldsOf(json)[field];
      if (prop && !prop.description) prop.description = description;
    }
  }
  return json;
}

/**
 * 从对象 schema 中取单个字段的 swagger 定义（用于 @ApiQuery 复用 zod 约束）
 * @example @ApiQuery({ name: "page", required: false, schema: fieldOf(UserListQuery, "page") })
 */
export const fieldOf = (schema: JsonSchema, field: string): JsonSchema => fieldsOf(schema)[field] ?? {};

/** 统一响应包本体：{ code, message, data, pagination? } */
const ENVELOPE = {
  code: { type: "integer", example: 0, description: "0 表示成功" },
  message: { type: "string", example: "success" },
};

/** data 的成功响应包装 */
export const ApiWrappedResponse = (description: string, data: JsonSchema, status: number = HttpStatus.OK) =>
  ApiResponse({
    status,
    description,
    schema: {
      type: "object",
      required: ["code", "message"],
      properties: {
        ...ENVELOPE,
        data,
      },
    },
  });

/** 分页响应包装：data 为数组，附 pagination */
export const ApiPaginationResponse = (description: string, items: JsonSchema, status: number = HttpStatus.OK) =>
  ApiResponse({
    status,
    description,
    schema: {
      type: "object",
      required: ["code", "message", "data", "pagination"],
      properties: {
        ...ENVELOPE,
        data: { type: "array", items },
        pagination: {
          type: "object",
          properties: {
            page: { type: "integer", example: 1 },
            pageSize: { type: "integer", example: 10 },
            total: { type: "integer", example: 42 },
          },
        },
      },
    },
  });

/** 错误响应包：{ code, message, errors?, errorCode? } */
const errorBody = (message: string) => ({
  type: "object",
  required: ["code", "message"],
  properties: {
    code: { type: "integer", example: message === "参数校验失败" ? 400 : undefined },
    message: { type: "string", example: message },
    errors: {
      type: "array",
      description: "参数校验失败时的字段级错误（仅 400）",
      items: {
        type: "object",
        properties: {
          field: { type: "string", example: "page" },
          message: { type: "string", example: "Too small" },
        },
      },
    },
    errorCode: { type: "string", description: "业务错误码（业务层 http-errors）" },
  },
});

/**
 * 通用错误响应（按需声明，避免每个接口重复写 description）
 * @example @ApiErrorResponses(400, 401, 404)
 */
export const ApiErrorResponses = (...statuses: number[]) =>
  applyDecorators(
    ...statuses.map((status) => {
      if (status === 400)
        return ApiBadRequestResponse({
          description: "参数校验失败",
          schema: errorBody("参数校验失败"),
        });
      if (status === 401)
        return ApiUnauthorizedResponse({
          description: "未登录或 token 失效",
          schema: {
            type: "object",
            properties: {
              code: { type: "integer", example: 401 },
              message: { type: "string", example: "请先登录" },
            },
          },
        });
      if (status === 403)
        return ApiForbiddenResponse({
          description: "无权限（需要管理员）",
          schema: {
            type: "object",
            properties: {
              code: { type: "integer", example: 403 },
              message: { type: "string", example: "需要管理员权限" },
            },
          },
        });
      if (status === 404)
        return ApiNotFoundResponse({
          description: "资源不存在",
          schema: {
            type: "object",
            properties: {
              code: { type: "integer", example: 404 },
              message: { type: "string", example: "文章不存在" },
            },
          },
        });
      return ApiResponse({
        status,
        description: `HTTP ${status}`,
        schema: errorBody("请求失败"),
      });
    })
  );

/** 常见路径参数：正整数 ID */
export const ApiIdParam = (name = "id", description = "资源 ID（正整数）") =>
  ApiParam({ name, schema: { type: "integer", minimum: 1 }, description });

/** slug 路径参数 */
export const ApiSlugParam = (name = "slug", description = "资源 slug") =>
  ApiParam({ name, schema: { type: "string", example: "nestjs-refactor" }, description });

export { ApiExtraModels };

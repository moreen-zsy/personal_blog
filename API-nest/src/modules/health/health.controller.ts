import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { getClient } from "../../config/redis_config.js";
import { Public } from "../../common/decorators.js";
import { ok } from "../../common/response.js";
import { ApiWrappedResponse } from "../../common/swagger.js";
import { isReady } from "../../utils/isReady.js";

@ApiTags("健康检查")
@Controller()
export class HealthController {
  /**
   * 健康检查（对齐旧版 GET /api/health）
   *
   * 优先读取 Redis 中的健康缓存（由探测任务写入），
   * 缓存为空时回源探测 MySQL / Redis 状态。
   */
  @Public()
  @Get("health")
  @ApiOperation({
    summary: "健康检查",
    description: "优先读取 Redis 中的探测结果；缓存为空时回源探测 MySQL / Redis。",
  })
  @ApiWrappedResponse("基础设施状态", {
    type: "object",
    properties: {
      isRedis: { type: "boolean", example: true },
      isMysql: { type: "boolean", example: true },
    },
    required: ["isRedis", "isMysql"],
  })
  async health() {
    const client = await getClient();
    const health = await client.hGetAll("health");
    if (health && Object.keys(health).length > 0) {
      return ok(
        {
          isMysql: health.isMysql === "1",
          isRedis: health.isRedis === "1",
        },
        "ok"
      );
    }
    const { isRedis, isMysql } = await isReady();
    return ok({ isRedis: isRedis === 1, isMysql: isMysql === 1 }, "ok");
  }
}

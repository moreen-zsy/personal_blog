import type { CallHandler, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { firstValueFrom, Observable, of } from "rxjs";
import { CacheTTL, ClearCache } from "../../src/common/decorators.js";
import { AppCacheInterceptor } from "../../src/common/app-cache.interceptor.js";
import { ClearCacheInterceptor } from "../../src/common/clear-cache.interceptor.js";
import { RedisCacheStore } from "../../src/common/redis-cache.store.js";
import { ok } from "../../src/common/response.js";
import { ResponseInterceptor } from "../../src/common/response.interceptor.js";

jest.mock("../../src/config/redis_config.js", () => {
  const { createRedisClientMock } = require("../mocks/redis.mock");
  const client = createRedisClientMock();
  return {
    getClient: async () => client,
    closeRedis: async () => {},
    __client: client,
  };
});

// 惰性构造：仅用于读取装饰器元数据（栈里的报错行会错位到下一个表达式）
let reflectorInstance: Reflector | undefined;
const reflector = () => (reflectorInstance ??= new Reflector());

/** 父类来自 ESM 包，TS 推不出继承构造签名，这里显式声明注入依赖 */
const AppCacheInterceptorCtor = AppCacheInterceptor as unknown as new (
  cacheManager: never,
  reflector: Reflector,
  store: RedisCacheStore
) => AppCacheInterceptor;

type Handler = () => unknown;

/** 给 handler 挂上方法装饰器元数据（等价于在控制器方法上使用装饰器） */
const decorate = (handler: Handler, decoratorsToApply: MethodDecorator[]): Handler => {
  const descriptor = Object.getOwnPropertyDescriptor({ handler }, "handler")!;
  for (const decorator of decoratorsToApply) decorator({}, "handler", descriptor);
  return handler;
};

const makeContext = (handler: Handler, req: Record<string, unknown>) =>
  ({
    getHandler: () => handler,
    getClass: () => class {},
    getType: () => "http",
    getArgs: () => [req, {}],
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({ status: jest.fn().mockReturnThis(), set: jest.fn() }),
    }),
  }) as unknown as ExecutionContext;

/** 清空内存 Redis 后返回一个新的 Redis 存储实例 */
const freshStore = async () => {
  const { getClient } = (await import("../../src/config/redis_config.js")) as unknown as {
    getClient: () => Promise<{ __store: Map<string, string> }>;
  };
  (await getClient()).__store.clear();
  return new RedisCacheStore();
};

/** 解包拦截器返回的（可能是 Promise<Observable>）流 */
const resolveStream = async (result: unknown): Promise<Observable<unknown>> => {
  if (result instanceof Observable) return result;
  if (result instanceof Promise) return (await result) as Observable<unknown>;
  throw new Error("unexpected interceptor result");
};

describe("AppCacheInterceptor 键规则", () => {
  it("默认键 = api:<method>:<originalUrl>（对齐旧版 cacheResponse）", async () => {
    const store = await freshStore();
    const interceptor = new AppCacheInterceptorCtor({} as never, reflector(), store);
    const handler = decorate(() => "x", []);

    const key = await interceptor["trackBy"](
      makeContext(handler, { method: "GET", originalUrl: "/api/articles/published?page=1" })
    );

    expect(key).toBe("api:GET:/api/articles/published?page=1");
  });

  it("@CacheTTL(ttl, key) 追加业务维度（如 slug 详情）", async () => {
    const store = await freshStore();
    const interceptor = new AppCacheInterceptorCtor({} as never, reflector(), store);
    const handler = decorate(() => ok({ id: 7 }), [CacheTTL(60, (ctx) => ctx.switchToHttp().getRequest().params.slug)]);

    const key = await interceptor["trackBy"](
      makeContext(handler, { method: "GET", originalUrl: "/api/articles/slug:foo", params: { slug: "foo" } })
    );

    expect(key).toBe("api:GET:/api/articles/slug:foo:foo");
  });
});

describe("缓存命中后的响应包装", () => {
  it("命中缓存返回的仍是 {code,message,data}（缓存包不会被二次包裹）", async () => {
    const store = await freshStore();
    const cache = new AppCacheInterceptorCtor({} as never, reflector(), store);
    const response = new ResponseInterceptor();
    const req = { method: "GET", originalUrl: "/api/articles/stats" };

    let calls = 0;
    const handler = decorate(() => {
      calls += 1;
      return ok({ id: calls });
    }, [CacheTTL(60), ClearCache([])]);

    // 模拟 Nest 全局拦截器链：缓存（外）→ 响应包装（内）
    const chained: CallHandler = {
      handle: () => response.intercept(makeContext(handler, req), { handle: () => of(handler()) }),
    };

    const run = async () => {
      const stream = await cache.intercept(makeContext(handler, req), chained);
      const ctxStream = await resolveStream(stream);
      return firstValueFrom(ctxStream);
    };

    expect(await run()).toEqual({ code: 0, message: "success", data: { id: 1 } });
    // 第二次命中缓存，业务逻辑不再执行，且响应包结构不变
    expect(await run()).toEqual({ code: 0, message: "success", data: { id: 1 } });
    expect(calls).toBe(1);
  });
});

describe("ClearCacheInterceptor", () => {
  it("请求成功后按 pattern 异步清理缓存", async () => {
    const store = await freshStore();
    const { getClient } = (await import("../../src/config/redis_config.js")) as unknown as {
      getClient: () => Promise<{ __store: Map<string, string> }>;
    };
    const client = await getClient();
    client.__store.set("api:GET:/api/articles/published", "{}");
    client.__store.set("api:GET:/api/articles/1", "{}");
    client.__store.set("api:GET:/api/articles/2", "{}");

    const handler = decorate(
      () => "done",
      [ClearCache(["api:GET:/api/articles/published", "api:GET:/api/articles/1"])]
    );
    const interceptor = new ClearCacheInterceptor(store, reflector());
    const ctx = makeContext(handler, { method: "POST", originalUrl: "/api/articles", params: {} });

    await firstValueFrom(await resolveStream(interceptor.intercept(ctx, { handle: () => of("done") })));
    await new Promise((resolve) => setTimeout(resolve, 30));

    expect(client.__store.has("api:GET:/api/articles/published")).toBe(false);
    expect(client.__store.has("api:GET:/api/articles/1")).toBe(false);
    expect(client.__store.has("api:GET:/api/articles/2")).toBe(true);
  });
});

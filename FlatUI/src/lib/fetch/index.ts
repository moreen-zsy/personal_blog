/**
 * 生产级fetch 封装
 * 特性：
 * 1. baseURL拼接， query参数序列化（支持数组/嵌套对象/Date/剔除null）
 * 2. 请求/响应/错误 拦截器（支持异步， 返回卸载函数）
 * 3. 超时控制（AbortController, 可叠加signal, 天然兼容TanStackQuery的取消机制）
 * 4. 错误归一化： HttpError(带status/data/url), HttpTiemoutError, 网络错误
 * 5. 自动重试： 指数退避 + 抖动， 默认只对幂等等请求在网络错误/429/5xx时重试， 可自定义retryOn
 * 6. JSON 自动序列化/反序列化； FormData/ Blob / URLSearchParams/ 字符串 原样透传
 * 7. 泛型返回值
 */

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD";

/* ---------------------------------- 错误类型 ---------------------------------- */

export class HttpError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly data: unknown;
  readonly url: string;

  constructor(payload: { status: number; statusText: string; data: unknown; url: string }) {
    super(`HTTP ${payload.status} ${payload.statusText} — ${payload.url}`);
    this.name = "HttpError";
    this.status = payload.status;
    this.statusText = payload.statusText;
    this.data = payload.data;
    this.url = payload.url;
  }
}

export class HttpTimeoutError extends Error {
  constructor(
    readonly url: string,
    readonly timeout: number
  ) {
    super(`Request to ${url} timed out after ${timeout}ms`);
    this.name = "HttpTimeoutError";
  }
}

/* ---------------------------------- 类型定义 ---------------------------------- */

export type ArrayFormat = "brackets" | "repeat" | "comma";

export interface RequestConfig {
  baseURL?: string;
  timeout?: number; // 默认 10s
  headers?: Record<string, string>;
  credentials?: RequestCredentials;
  retries?: number; // 默认 0
  retryDelay?: number | ((attempt: number) => number);
  /** query 中数组的序列化风格，默认 brackets：key[]=a&key[]=b */
  arrayFormat?: ArrayFormat;
}

export interface RequestOptions {
  method?: HttpMethod;
  params?: Record<string, unknown>;
  data?: unknown;
  headers?: Record<string, string>;
  timeout?: number;
  signal?: AbortSignal;
  retries?: number;
  retryOn?: (error: unknown, attempt: number) => boolean;
  /** 设为 false 时返回原始 Response（用于下载 / 流式） */
  parseResponse?: boolean;
}

type RequestInterceptor = (url: string, init: RequestInit, options: RequestOptions) => void | Promise<void>;

type ResponseInterceptor = (response: Response) => undefined | Response | Promise<undefined | Response>;

type ErrorInterceptor = (error: unknown) => void | Promise<void>;

/* ---------------------------------- 工具函数 ---------------------------------- */

/** 解析相对路径的基准：优先 baseURL，其次当前页面 origin */
function resolveBase(baseURL: string): string {
  if (baseURL) {
    // 允许传入 '/api' 这类相对 baseURL
    return typeof location !== "undefined" ? new URL(baseURL, location.origin).toString() : baseURL;
  }
  return typeof location !== "undefined" ? location.origin : "http://localhost";
}

function buildURL(
  baseURL: string,
  url: string,
  params?: Record<string, unknown>,
  arrayFormat: ArrayFormat = "brackets"
): string {
  // 绝对 URL 直接使用，相对 URL 以 baseURL 为基准解析
  const full = /^https?:\/\//i.test(url) ? new URL(url) : new URL(url, resolveBase(baseURL));

  if (!params) return full.toString();

  const search = full.searchParams;

  const append = (key: string, value: unknown): void => {
    if (value === undefined || value === null) return;

    if (value instanceof Date) {
      search.append(key, value.toISOString());
      return;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) return;
      switch (arrayFormat) {
        case "repeat":
          value.forEach((v) => append(key, v));
          break;
        case "comma":
          // 仅对原始值做逗号拼接，对象 / 数组继续递归
          if (value.every((v) => v === null || typeof v !== "object")) {
            search.append(key, value.map(String).join(","));
          } else {
            value.forEach((v) => append(`${key}[]`, v));
          }
          break;
        case "brackets":
        default:
          value.forEach((v) => append(`${key}[]`, v));
          break;
      }
      return;
    }

    if (typeof value === "object") {
      Object.entries(value as Record<string, unknown>).forEach(([k, v]) => append(`${key}[${k}]`, v));
      return;
    }

    search.append(key, String(value));
  };

  Object.entries(params).forEach(([k, v]) => append(k, v));
  return full.toString();
}

/** 合并 Headers：后面的覆盖前面的，且大小写不敏感 */
function mergeHeaders(base?: Record<string, string>, override?: Record<string, string>): Headers {
  const headers = new Headers(base);
  Object.entries(override ?? {}).forEach(([k, v]) => headers.set(k, v));
  return headers;
}

/** 合并多个 AbortSignal，优先使用原生 AbortSignal.any */
function composeSignal(...signals: Array<AbortSignal | undefined>): AbortSignal | undefined {
  const valid = signals.filter((s): s is AbortSignal => Boolean(s));
  if (valid.length === 0) return undefined;
  if (valid.length === 1) return valid[0];

  if (typeof AbortSignal !== "undefined" && "any" in AbortSignal) {
    return AbortSignal.any(valid);
  }

  // 兜底：不支持 AbortSignal.any 的环境，手写合并（无泄漏风险：仅随请求生命周期存活）
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  valid.forEach((s) => {
    if (s.aborted) controller.abort();
    else s.addEventListener("abort", onAbort, { once: true });
  });
  return controller.signal;
}

/** 根据 content-type 解析响应体 */
async function parseBody(res: Response): Promise<unknown> {
  if (res.status === 204 || res.status === 205) return null;

  const contentType = res.headers.get("content-type") ?? "";
  const text = await res.text();
  if (!text) return null;

  if (contentType.includes("application/json") || contentType.includes("+json")) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  // 未声明 content-type 时，尝试按 JSON 解析，失败则原样返回
  if (!contentType) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  return text;
}

function isRetryableMethod(method: HttpMethod): boolean {
  return method === "GET" || method === "HEAD";
}

function defaultRetryOn(error: unknown): boolean {
  if (error instanceof HttpTimeoutError) return true;
  if (error instanceof HttpError) return error.status === 429 || error.status >= 500;
  // fetch 抛出的 TypeError（DNS 失败、断网等）视为可重试
  return error instanceof TypeError;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTimeoutReason(reason: unknown): boolean {
  return reason instanceof DOMException && reason.name === "TimeoutError";
}

/* ---------------------------------- 核心工厂 ---------------------------------- */

export function createHttpClient(config: RequestConfig = {}) {
  const requestInterceptors: RequestInterceptor[] = [];
  const responseInterceptors: ResponseInterceptor[] = [];
  const errorInterceptors: ErrorInterceptor[] = [];

  async function request<T = unknown>(url: string, options: RequestOptions = {}): Promise<T> {
    const method = options.method ?? "GET";
    const timeout = options.timeout ?? config.timeout ?? 10_000;
    const maxRetries = options.retries ?? config.retries ?? 0;
    const fullURL = buildURL(config.baseURL ?? "", url, options.params, config.arrayFormat);

    // ---- body & headers ----
    const headers = mergeHeaders(config.headers, options.headers);
    let body: BodyInit | undefined;

    if (options.data !== undefined && method !== "GET" && method !== "HEAD") {
      if (
        options.data instanceof FormData ||
        options.data instanceof Blob ||
        options.data instanceof URLSearchParams ||
        typeof options.data === "string"
      ) {
        // 浏览器会自动带上 boundary 等，不能手动设置 Content-Type
        body = options.data;
      } else {
        if (!headers.has("content-type")) headers.set("Content-Type", "application/json");
        body = JSON.stringify(options.data);
      }
    }

    const init: RequestInit = { method, headers, body, credentials: config.credentials };

    for (const fn of requestInterceptors) {
      await fn(fullURL, init, options);
    }

    // ---- 重试循环 ----
    for (let attempt = 0; ; attempt++) {
      const timeoutSignal = AbortSignal.timeout(timeout);
      const signal = composeSignal(timeoutSignal, options.signal);

      try {
        let res = await fetch(fullURL, { ...init, signal });

        for (const fn of responseInterceptors) {
          const replaced = await fn(res);
          if (replaced instanceof Response) res = replaced;
        }

        const parsed = await parseBody(res);

        if (!res.ok) {
          throw new HttpError({
            status: res.status,
            statusText: res.statusText,
            data: parsed,
            url: fullURL,
          });
        }

        if (options.parseResponse === false) return res as unknown as T;
        return parsed as T;
      } catch (error) {
        // 把原生 TimeoutError 归一化为 HttpTimeoutError
        const normalized =
          isTimeoutReason(signal?.reason) && !(error instanceof HttpTimeoutError)
            ? new HttpTimeoutError(fullURL, timeout)
            : error;

        for (const fn of errorInterceptors) {
          await fn(normalized);
        }

        const canRetry =
          attempt < maxRetries &&
          isRetryableMethod(method) &&
          (options.retryOn?.(normalized, attempt) ?? defaultRetryOn(normalized));

        if (canRetry) {
          const delay =
            typeof config.retryDelay === "function"
              ? config.retryDelay(attempt)
              : (config.retryDelay ?? Math.min(1000 * 2 ** attempt, 8000)) + Math.random() * 300;
          await sleep(delay);
          continue;
        }

        throw normalized;
      }
    }
  }

  /* ------------------------------ 便捷方法 ------------------------------ */

  const client = {
    request,

    get: <T = unknown>(url: string, opts: Omit<RequestOptions, "method" | "data"> = {}) =>
      request<T>(url, { ...opts, method: "GET" }),

    post: <T = unknown>(url: string, data?: unknown, opts: Omit<RequestOptions, "method" | "data"> = {}) =>
      request<T>(url, { ...opts, method: "POST", data }),

    put: <T = unknown>(url: string, data?: unknown, opts: Omit<RequestOptions, "method" | "data"> = {}) =>
      request<T>(url, { ...opts, method: "PUT", data }),

    patch: <T = unknown>(url: string, data?: unknown, opts: Omit<RequestOptions, "method" | "data"> = {}) =>
      request<T>(url, { ...opts, method: "PATCH", data }),

    delete: <T = unknown>(url: string, opts: Omit<RequestOptions, "method" | "data"> = {}) =>
      request<T>(url, { ...opts, method: "DELETE" }),

    /** 拦截器：use 返回卸载函数 */
    interceptors: {
      request: {
        use(fn: RequestInterceptor) {
          requestInterceptors.push(fn);
          return () => {
            const i = requestInterceptors.indexOf(fn);
            if (i > -1) requestInterceptors.splice(i, 1);
          };
        },
      },
      response: {
        use(onFulfilled?: ResponseInterceptor, onRejected?: ErrorInterceptor) {
          if (onFulfilled) {
            responseInterceptors.push(onFulfilled);
            return () => {
              const i = responseInterceptors.indexOf(onFulfilled);
              if (i > -1) responseInterceptors.splice(i, 1);
            };
          }
          if (onRejected) errorInterceptors.push(onRejected);
          return () => {};
        },
      },
    },
  };

  return client;
}

/* ---------------------------------- 默认实例 ---------------------------------- */

export const http = createHttpClient({
  baseURL: "/api",
  timeout: 10_000,
  retries: 2,
});

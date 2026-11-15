/**
 * 统一响应封装
 *
 * 对齐旧版 BaseController（API/src/controller/base.ts）的响应契约：
 *   - ok()        → 200 { code: 0, message, data }
 *   - created()   → 201 { code: 0, message, data }
 *   - page()      → 200 { code: 0, message, data, pagination }
 *   - noContent() → 204 { code: 0, message }
 *
 * 控制器返回这些封装对象，由 ResponseInterceptor 统一转换为 HTTP 响应。
 */

export class OkResult<T> {
    constructor(
        public readonly data: T,
        public readonly message = "success"
    ) {}
}

export class CreatedResult<T> {
    constructor(
        public readonly data: T,
        public readonly message = "创建成功"
    ) {}
}

export class PageResult<T> {
    constructor(
        public readonly rows: T[],
        public readonly page: number,
        public readonly pageSize: number,
        public readonly total: number
    ) {}
}

export class NoContentResult {
    constructor(public readonly message = "删除成功") {}
}

export const ok = <T>(data: T, message = "success"): OkResult<T> =>
    new OkResult(data, message);

export const created = <T>(data: T, message = "创建成功"): CreatedResult<T> =>
    new CreatedResult(data, message);

export const page = <T>(
    rows: T[],
    pageNum: number,
    pageSize: number,
    total: number
): PageResult<T> => new PageResult(rows, pageNum, pageSize, total);

export const noContent = (message = "删除成功"): NoContentResult =>
    new NoContentResult(message);

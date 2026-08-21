// 后端统一返回结构
export interface ApiResponse<T = unknown> {
    code: number;
    data: T;
    message: string;
}

// 分页通用结构
export interface PaginatedData<T> {
    list: T[];
    total: number;
    page: number;
    pageSize: number;
}

// 业务错误（非 HTTP 错误）
export class BusinessError extends Error {
    constructor(
        public code: number,
        message: string,
        public data?: unknown
    ) {
        super(message);
        this.name = "BusinessError";
    }
}

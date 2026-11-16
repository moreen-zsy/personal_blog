export class AppError extends Error {
    statusCode;
    code;
    constructor(statusCode, code, message) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.name = "AppError";
    }
}
export const errorHandler = (err, _req, res, _next) => {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            code: err.statusCode,
            message: err.message,
            errorCode: err.code,
        });
    }
    console.error("Unhandled error:", err);
    res.status(500).json({
        code: 500,
        message: "服务器内部错误",
    });
};

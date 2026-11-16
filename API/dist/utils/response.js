export const success = (data, message = "success") => ({
    code: 0,
    message,
    data,
});
export const paginated = (list, page, pageSize, total) => ({
    code: 0,
    message: "success",
    data: list,
    pagination: { page, pageSize, total },
});
export const error = (code, message) => ({
    code,
    message,
});

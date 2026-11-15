/** 统一的分页返回结构 */
export interface Paginated<T> {
    list: T[];
    page: number;
    pageSize: number;
    total: number;
}

export function paginated<T>(
    rows: T[],
    page: number,
    pageSize: number,
    total: number
): Paginated<T> {
    return { list: rows, page, pageSize, total };
}

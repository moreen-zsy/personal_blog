export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data?: T;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
  };
}

export const success = <T>(data: T, message = "success"): ApiResponse<T> => ({
  code: 0,
  message,
  data,
});

export const paginated = <T>(
  list: T[],
  page: number,
  pageSize: number,
  total: number
): ApiResponse<T[]> => ({
  code: 0,
  message: "success",
  data: list,
  pagination: { page, pageSize, total },
});

export const error = (code: number, message: string): ApiResponse => ({
  code,
  message,
});

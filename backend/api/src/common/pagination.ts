export type PaginationParams = {
  page?: number;
  limit?: number;
};

/** Matches frontend/src/components/ui/Pagination.tsx props 1:1. */
export type PagerMeta = {
  page: number;
  pages: number;
  limit: number;
  from: number;
  to: number;
  total: number;
};

export type PaginatedResult<T> = {
  data: T[];
  pager: PagerMeta;
};

export function parsePagination(
  page?: string,
  limit?: string,
): PaginationParams | undefined {
  if (page === undefined && limit === undefined) return undefined;
  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 6));
  return { page: parsedPage, limit: parsedLimit };
}

export function paginateArray<T>(
  rows: T[],
  pagination?: PaginationParams,
): T[] | PaginatedResult<T> {
  if (!pagination) return rows;
  const limit = pagination.limit ?? 6;
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / limit));
  const current = Math.min(Math.max(1, pagination.page ?? 1), pages);
  const start = (current - 1) * limit;
  const data = rows.slice(start, start + limit);
  return {
    data,
    pager: {
      page: current,
      pages,
      limit,
      from: total ? start + 1 : 0,
      to: Math.min(start + limit, total),
      total,
    },
  };
}

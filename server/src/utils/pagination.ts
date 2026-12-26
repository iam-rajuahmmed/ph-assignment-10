export interface PaginationQuery {
  page?: string;
  limit?: string;
  sortBy?: string;
  sortOrder?: string;
}

export function parsePagination(
  query: PaginationQuery,
  allowedSortFields: string[] = ['createdAt'],
  defaultSortField = 'createdAt'
) {
  const page = Math.max(1, parseInt(query.page || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit || '10', 10) || 10));
  const skip = (page - 1) * limit;

  const sortField =
    query.sortBy && allowedSortFields.includes(query.sortBy)
      ? query.sortBy
      : defaultSortField;
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  return {
    page,
    limit,
    skip,
    sort: { [sortField]: sortOrder } as Record<string, 1 | -1>,
  };
}

export function normalizePagination({ page = 1, limit = 12, maxLimit = 50 } = {}) {
  const safePage = Math.max(1, Math.trunc(Number(page) || 1));
  const safeLimit = Math.min(maxLimit, Math.max(1, Math.trunc(Number(limit) || 12)));
  const offset = (safePage - 1) * safeLimit;
  return { page: safePage, limit: safeLimit, offset };
}

export function buildPaginationMeta({ page, limit, total }) {
  const safeTotal = Math.max(0, Number(total) || 0);
  const totalPages = Math.max(1, Math.ceil(safeTotal / limit));
  return {
    page,
    limit,
    total: safeTotal,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

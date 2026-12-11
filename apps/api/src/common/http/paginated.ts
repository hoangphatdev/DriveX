import type { PaginationMeta } from '@drivex/shared';

/**
 * Marker wrapper for paginated payloads. The global response interceptor
 * lifts `data` and `meta` to the top-level success envelope.
 */
export class PaginatedResult<T> {
  constructor(
    readonly data: T[],
    readonly meta: PaginationMeta,
  ) {}
}

export function paginate<T>(data: T[], total: number, page: number, limit: number): PaginatedResult<T> {
  return new PaginatedResult(data, {
    page,
    limit,
    total,
    totalPages: limit > 0 ? Math.ceil(total / limit) : 0,
  });
}

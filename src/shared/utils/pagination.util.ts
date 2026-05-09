import { PaginationDto } from '@/shared/dto/pagination.dto';
import type { FindAllResponse } from '@/shared/base/base.interface.repository';

export type PaginationMeta = {
  count: number;
  page: number;
  limit: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
};

export type PaginatedResponse<T> = {
  items: T[];
  pagination: PaginationMeta;
};

export function buildPaginationResponse<T>(
  pagination: PaginationDto,
  result: FindAllResponse<T>,
): PaginatedResponse<T> {
  const page = pagination.page ?? 1;
  const limit = pagination.limit ?? 10;
  const total_pages = limit > 0 ? Math.ceil(result.count / limit) : 0;

  return {
    items: result.items,
    pagination: {
      count: result.count,
      page,
      limit,
      total_pages,
      has_next: page < total_pages,
      has_prev: page > 1,
    },
  };
}

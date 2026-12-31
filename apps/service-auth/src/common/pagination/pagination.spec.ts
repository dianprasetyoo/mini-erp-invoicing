import { describe, expect, it } from 'vitest';
import { paginate, type PaginationQueryDto, toSkipTake } from './pagination.js';

const query = { page: 3, limit: 10 } as PaginationQueryDto;

describe('pagination', () => {
  it('turns page and limit into skip and take', () => {
    expect(toSkipTake(query)).toEqual({ skip: 20, take: 10 });
  });

  it('rounds total pages up', () => {
    expect(paginate(['a'], 21, query).meta).toEqual({
      page: 3,
      limit: 10,
      total: 21,
      totalPages: 3,
    });
  });
});

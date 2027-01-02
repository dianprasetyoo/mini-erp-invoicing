import { describe, expect, it } from 'vitest';
import { toQueryString } from './query-string.js';

describe('toQueryString', () => {
  it('drops empty values', () => {
    expect(toQueryString({ search: '', page: 2, status: undefined, customerId: null })).toBe(
      '?page=2',
    );
  });

  it('keeps false and zero', () => {
    expect(toQueryString({ overdue: false, page: 0 })).toBe('?overdue=false&page=0');
  });

  it('returns nothing when there is nothing to send', () => {
    expect(toQueryString()).toBe('');
  });
});

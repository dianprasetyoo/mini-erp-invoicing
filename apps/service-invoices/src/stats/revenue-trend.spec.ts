import { describe, expect, it } from 'vitest';
import { fillMonths, lastMonths } from './revenue-trend.js';

describe('lastMonths', () => {
  it('lists the months up to this one, oldest first', () => {
    expect(lastMonths(new Date('2027-03-15T10:00:00.000Z'), 3)).toEqual([
      '2027-01',
      '2027-02',
      '2027-03',
    ]);
  });

  it('goes back across the new year', () => {
    expect(lastMonths(new Date('2027-01-01T00:00:00.000Z'), 6)).toEqual([
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
      '2027-01',
    ]);
  });

  it('is not thrown off by the 31st', () => {
    expect(lastMonths(new Date('2027-03-31T00:00:00.000Z'), 2)).toEqual(['2027-02', '2027-03']);
  });
});

describe('fillMonths', () => {
  it('puts zero in months without payments', () => {
    const revenue = new Map([['2027-02', '1500000.00']]);

    expect(fillMonths(['2027-01', '2027-02', '2027-03'], revenue)).toEqual([
      { month: '2027-01', revenue: '0.00' },
      { month: '2027-02', revenue: '1500000.00' },
      { month: '2027-03', revenue: '0.00' },
    ]);
  });
});

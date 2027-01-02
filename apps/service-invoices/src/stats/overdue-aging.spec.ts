import { describe, expect, it } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { ageBucket, summarizeOverdue } from './overdue-aging.js';

const today = new Date('2027-03-15T00:00:00.000Z');
const due = (date: string, count: number, amount: string) => ({
  dueDate: new Date(`${date}T00:00:00.000Z`),
  count,
  amount: new Prisma.Decimal(amount),
});

describe('ageBucket', () => {
  it.each([
    [1, '1-30'],
    [30, '1-30'],
    [31, '31-60'],
    [60, '31-60'],
    [61, '61+'],
    [400, '61+'],
  ])('puts %i days overdue in %s', (days, bucket) => {
    expect(ageBucket(days)).toBe(bucket);
  });
});

describe('summarizeOverdue', () => {
  it('splits overdue invoices by how many days late they are', () => {
    const overdue = summarizeOverdue(
      [
        due('2027-03-14', 1, '100000'),
        due('2027-02-13', 2, '250000.50'),
        due('2027-02-12', 1, '300000'),
        due('2026-12-01', 1, '900000'),
      ],
      today,
    );

    expect(overdue).toEqual({
      count: 5,
      amount: '1550000.50',
      aging: [
        { bucket: '1-30', count: 3, amount: '350000.50' },
        { bucket: '31-60', count: 1, amount: '300000.00' },
        { bucket: '61+', count: 1, amount: '900000.00' },
      ],
    });
  });

  it('still lists all three buckets when nothing is overdue', () => {
    expect(summarizeOverdue([], today)).toEqual({
      count: 0,
      amount: '0.00',
      aging: [
        { bucket: '1-30', count: 0, amount: '0.00' },
        { bucket: '31-60', count: 0, amount: '0.00' },
        { bucket: '61+', count: 0, amount: '0.00' },
      ],
    });
  });
});

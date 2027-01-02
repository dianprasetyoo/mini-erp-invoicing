import type { InvoiceStats, OverdueAgeBucket } from '@mini-erp/contracts';
import { Prisma } from '../generated/prisma/client.js';
import { toMoney } from '../invoices/invoice-totals.js';

export interface DueDateTotals {
  dueDate: Date;
  count: number;
  amount: Prisma.Decimal;
}

const AGE_BUCKETS: readonly OverdueAgeBucket[] = ['1-30', '31-60', '61+'];
const DAY_MS = 24 * 60 * 60 * 1000;

export function ageBucket(daysOverdue: number): OverdueAgeBucket {
  if (daysOverdue <= 30) return '1-30';
  if (daysOverdue <= 60) return '31-60';
  return '61+';
}

const sumCount = (rows: DueDateTotals[]) => rows.reduce((sum, row) => sum + row.count, 0);
const sumAmount = (rows: DueDateTotals[]) =>
  toMoney(rows.reduce((sum, row) => sum.plus(row.amount), new Prisma.Decimal(0)));

// both dates are UTC midnights, so the difference is a whole number of days
export function summarizeOverdue(rows: DueDateTotals[], today: Date): InvoiceStats['overdue'] {
  const daysOverdue = (dueDate: Date) => Math.round((today.getTime() - dueDate.getTime()) / DAY_MS);

  return {
    count: sumCount(rows),
    amount: sumAmount(rows),
    aging: AGE_BUCKETS.map((bucket) => {
      const inBucket = rows.filter((row) => ageBucket(daysOverdue(row.dueDate)) === bucket);
      return { bucket, count: sumCount(inBucket), amount: sumAmount(inBucket) };
    }),
  };
}

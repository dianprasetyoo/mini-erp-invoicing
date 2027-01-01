import type { MonthlyRevenue } from '@mini-erp/contracts';

// YYYY-MM of the last `count` months up to and including this one, oldest first (UTC)
export function lastMonths(today: Date, count: number): string[] {
  return Array.from({ length: count }, (_, i) => {
    const month = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - (count - 1 - i), 1),
    );
    return month.toISOString().slice(0, 7);
  });
}

// months without payments still show up, with zero, so the chart has no gaps
export function fillMonths(
  months: string[],
  revenueByMonth: Map<string, string>,
): MonthlyRevenue[] {
  return months.map((month) => ({ month, revenue: revenueByMonth.get(month) ?? '0.00' }));
}

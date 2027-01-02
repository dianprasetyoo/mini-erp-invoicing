import { Injectable } from '@nestjs/common';
import { INVOICE_STATUSES, type InvoiceStats, type InvoiceStatus } from '@mini-erp/contracts';
import { toMoney } from '../invoices/invoice-totals.js';
import { toInvoiceSummary } from '../invoices/invoice.mapper.js';
import { summarizeOverdue } from './overdue-aging.js';
import { fillMonths, lastMonths } from './revenue-trend.js';
import { StatsRepository } from './stats.repository.js';

const TREND_MONTHS = 6;
const RECENT_INVOICES = 5;
const TOP_CUSTOMERS = 5;

@Injectable()
export class StatsService {
  constructor(private readonly stats: StatsRepository) {}

  async summary(): Promise<InvoiceStats> {
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const months = lastMonths(today, TREND_MONTHS);

    const [totals, overdue, paid, recent, topCustomers] = await Promise.all([
      this.stats.totalsByStatus(),
      this.stats.overdueByDueDate(today),
      this.stats.paidRevenueByMonth(new Date(`${months[0]}-01T00:00:00.000Z`)),
      this.stats.recent(RECENT_INVOICES),
      this.stats.topPaidCustomers(TOP_CUSTOMERS),
    ]);

    const byStatus = new Map(totals.map((total) => [total.status, total]));
    const countByStatus = Object.fromEntries(
      INVOICE_STATUSES.map((status) => [status, byStatus.get(status)?.count ?? 0]),
    ) as Record<InvoiceStatus, number>;
    const amountOf = (status: InvoiceStatus) => toMoney(byStatus.get(status)?.amount ?? 0);

    return {
      invoiceCount: totals.reduce((sum, total) => sum + total.count, 0),
      countByStatus,
      revenue: amountOf('PAID'),
      outstanding: amountOf('SENT'),
      overdue: summarizeOverdue(overdue, today),
      revenueTrend: fillMonths(
        months,
        new Map(paid.map((row) => [row.month, toMoney(row.revenue)])),
      ),
      recentInvoices: recent.map((row) => toInvoiceSummary(row, today)),
      topCustomers: topCustomers.map((row) => ({ ...row, revenue: toMoney(row.revenue) })),
    };
  }
}

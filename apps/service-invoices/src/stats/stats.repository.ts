import { Injectable } from '@nestjs/common';
import { type Invoice, type InvoiceStatus, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { DueDateTotals } from './overdue-aging.js';

export interface StatusTotals {
  status: InvoiceStatus;
  count: number;
  amount: Prisma.Decimal;
}

export interface CustomerRevenue {
  customerId: string;
  customerName: string;
  paidInvoiceCount: number;
  revenue: Prisma.Decimal;
}

@Injectable()
export class StatsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async totalsByStatus(): Promise<StatusTotals[]> {
    const groups = await this.prisma.invoice.groupBy({
      by: ['status'],
      _count: { _all: true },
      _sum: { totalAmount: true },
    });
    return groups.map((group) => ({
      status: group.status,
      count: group._count._all,
      amount: group._sum.totalAmount ?? new Prisma.Decimal(0),
    }));
  }

  // one row per due date keeps it small; the service puts each date into an age bucket
  async overdueByDueDate(today: Date): Promise<DueDateTotals[]> {
    const groups = await this.prisma.invoice.groupBy({
      by: ['dueDate'],
      where: { status: 'SENT', dueDate: { lt: today } },
      _count: { _all: true },
      _sum: { totalAmount: true },
    });
    return groups.map((group) => ({
      dueDate: group.dueDate,
      count: group._count._all,
      amount: group._sum.totalAmount ?? new Prisma.Decimal(0),
    }));
  }

  // revenue belongs to the month the invoice was marked paid, which only the history knows
  async paidRevenueByMonth(since: Date): Promise<{ month: string; revenue: Prisma.Decimal }[]> {
    return this.prisma.$queryRaw`
      SELECT to_char(date_trunc('month', h.changed_at AT TIME ZONE 'UTC'), 'YYYY-MM') AS month,
             SUM(i.total_amount) AS revenue
      FROM invoices.invoice_status_histories h
      JOIN invoices.invoices i ON i.id = h.invoice_id
      WHERE h.to_status = 'PAID' AND h.changed_at >= ${since}
      GROUP BY 1`;
  }

  async topPaidCustomers(take: number): Promise<CustomerRevenue[]> {
    const groups = await this.prisma.invoice.groupBy({
      by: ['customerId'],
      where: { status: 'PAID' },
      _count: { _all: true },
      _sum: { totalAmount: true },
      orderBy: [{ _sum: { totalAmount: 'desc' } }, { customerId: 'asc' }],
      take,
    });
    if (groups.length === 0) return [];

    // the name is a snapshot per invoice, so take it from their latest paid one
    const latest = await this.prisma.invoice.findMany({
      where: { status: 'PAID', customerId: { in: groups.map((group) => group.customerId) } },
      orderBy: [{ createdAt: 'desc' }, { invoiceNo: 'desc' }],
      distinct: ['customerId'],
      select: { customerId: true, customerName: true },
    });
    const names = new Map(latest.map((row) => [row.customerId, row.customerName]));

    return groups.map((group) => ({
      customerId: group.customerId,
      customerName: names.get(group.customerId) ?? '',
      paidInvoiceCount: group._count._all,
      revenue: group._sum.totalAmount ?? new Prisma.Decimal(0),
    }));
  }

  recent(take: number): Promise<Invoice[]> {
    return this.prisma.invoice.findMany({
      orderBy: [{ createdAt: 'desc' }, { invoiceNo: 'desc' }],
      take,
    });
  }
}

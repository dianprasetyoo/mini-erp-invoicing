import { Injectable } from '@nestjs/common';
import { type Invoice, type InvoiceStatus, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface StatusTotals {
  status: InvoiceStatus;
  count: number;
  amount: Prisma.Decimal;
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

  async overdue(today: Date): Promise<{ count: number; amount: Prisma.Decimal }> {
    const result = await this.prisma.invoice.aggregate({
      where: { status: 'SENT', dueDate: { lt: today } },
      _count: { _all: true },
      _sum: { totalAmount: true },
    });
    return {
      count: result._count._all,
      amount: result._sum.totalAmount ?? new Prisma.Decimal(0),
    };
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

  recent(take: number): Promise<Invoice[]> {
    return this.prisma.invoice.findMany({
      orderBy: [{ createdAt: 'desc' }, { invoiceNo: 'desc' }],
      take,
    });
  }
}

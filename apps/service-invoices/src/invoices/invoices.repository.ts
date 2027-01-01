import { Injectable } from '@nestjs/common';
import type { Invoice, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { InvoiceWithItems } from './invoice.mapper.js';

// uuid v7 ids grow over time, so ordering by id keeps items in the order they were added
const withItems = { items: { orderBy: { id: 'asc' } } } satisfies Prisma.InvoiceInclude;

@Injectable()
export class InvoicesRepository {
  constructor(private readonly prisma: PrismaService) {}

  // a nested create runs as one transaction: the invoice, its items and the first history row
  // are saved together or not at all
  create(data: Prisma.InvoiceCreateInput): Promise<InvoiceWithItems> {
    return this.prisma.invoice.create({ data, include: withItems });
  }

  findById(id: string): Promise<InvoiceWithItems | null> {
    return this.prisma.invoice.findUnique({ where: { id }, include: withItems });
  }

  // the status is part of the condition, so an invoice sent a moment ago is not changed
  async updateDraft(id: string, data: Prisma.InvoiceUpdateManyMutationInput): Promise<boolean> {
    const { count } = await this.prisma.invoice.updateMany({
      where: { id, status: 'DRAFT' },
      data,
    });
    return count === 1;
  }

  async findMany(params: {
    where: Prisma.InvoiceWhereInput;
    orderBy: Prisma.InvoiceOrderByWithRelationInput;
    skip: number;
    take: number;
  }): Promise<{ rows: Invoice[]; total: number }> {
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.invoice.findMany({
        where: params.where,
        // invoiceNo as tie-breaker keeps pages stable when dates or totals repeat
        orderBy: [params.orderBy, { invoiceNo: 'desc' }],
        skip: params.skip,
        take: params.take,
      }),
      this.prisma.invoice.count({ where: params.where }),
    ]);
    return { rows, total };
  }
}

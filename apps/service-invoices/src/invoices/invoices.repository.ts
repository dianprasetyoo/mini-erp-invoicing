import { Injectable } from '@nestjs/common';
import type {
  Invoice,
  InvoiceStatus,
  InvoiceStatusHistory,
  Prisma,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { InvoiceWithItems } from './invoice.mapper.js';

// uuid v7 ids grow over time, so ordering by id keeps items in the order they were added
const withItems = { items: { orderBy: { id: 'asc' } } } satisfies Prisma.InvoiceInclude;

export interface ItemData {
  description: string;
  quantity: number;
  unitPrice: Prisma.Decimal | string;
  amount: Prisma.Decimal;
}

// what a service may do while it holds the lock on one invoice
export class LockedInvoice {
  constructor(private readonly tx: Prisma.TransactionClient) {}

  // FOR UPDATE makes parallel changes to the same invoice wait for each other, so totals
  // are always summed from the latest items and a status can't change halfway through
  async lock(id: string): Promise<InvoiceWithItems | null> {
    await this.tx.$queryRaw`SELECT 1 FROM invoices.invoices WHERE id = ${id}::uuid FOR UPDATE`;
    return this.reload(id);
  }

  reload(id: string): Promise<InvoiceWithItems | null> {
    return this.tx.invoice.findUnique({ where: { id }, include: withItems });
  }

  async addItem(invoiceId: string, data: ItemData): Promise<void> {
    await this.tx.invoiceItem.create({ data: { ...data, invoiceId } });
  }

  async updateItem(itemId: string, data: ItemData): Promise<void> {
    await this.tx.invoiceItem.update({ where: { id: itemId }, data });
  }

  async deleteItem(itemId: string): Promise<void> {
    await this.tx.invoiceItem.delete({ where: { id: itemId } });
  }

  async setTotal(invoiceId: string, totalAmount: Prisma.Decimal): Promise<void> {
    await this.tx.invoice.update({ where: { id: invoiceId }, data: { totalAmount } });
  }

  // the status and its history row are written in the same transaction, so they never disagree
  async changeStatus(
    invoiceId: string,
    change: { from: InvoiceStatus; to: InvoiceStatus; changedById: string; note: string | null },
  ): Promise<void> {
    await this.tx.invoice.update({
      where: { id: invoiceId },
      data: {
        status: change.to,
        history: {
          create: {
            fromStatus: change.from,
            toStatus: change.to,
            changedById: change.changedById,
            note: change.note,
          },
        },
      },
    });
  }
}

@Injectable()
export class InvoicesRepository {
  constructor(private readonly prisma: PrismaService) {}

  // a nested create runs as one transaction: the invoice, its items and the first history row
  // are saved together or not at all
  create(data: Prisma.InvoiceCreateInput): Promise<InvoiceWithItems> {
    return this.prisma.invoice.create({ data, include: withItems });
  }

  withLock<T>(work: (invoice: LockedInvoice) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((tx) => work(new LockedInvoice(tx)));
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

  async findHistory(invoiceId: string): Promise<InvoiceStatusHistory[] | null> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      select: { history: { orderBy: [{ changedAt: 'asc' }, { id: 'asc' }] } },
    });
    return invoice?.history ?? null;
  }

  async countByStatus(
    where: Prisma.InvoiceWhereInput,
  ): Promise<{ status: InvoiceStatus; count: number }[]> {
    const groups = await this.prisma.invoice.groupBy({
      by: ['status'],
      where,
      _count: { _all: true },
    });
    return groups.map((group) => ({ status: group.status, count: group._count._all }));
  }

  count(where: Prisma.InvoiceWhereInput): Promise<number> {
    return this.prisma.invoice.count({ where });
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

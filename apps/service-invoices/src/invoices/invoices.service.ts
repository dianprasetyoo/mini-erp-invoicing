import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ErrorCode,
  type InvoiceCounts,
  type InvoiceDetail,
  InvoiceStatus,
  type InvoiceStatusChange,
  type InvoiceSummary,
  type Paginated,
} from '@mini-erp/contracts';
import { paginate, toSkipTake } from '../common/pagination/pagination.js';
import type { Prisma } from '../generated/prisma/client.js';
import { type Caller, CustomersClient } from './customers.client.js';
import { InvoicesRepository, type LockedInvoice } from './invoices.repository.js';
import type { ChangeStatusDto } from './dto/change-status.dto.js';
import type { CreateInvoiceItemDto } from './dto/create-invoice-item.dto.js';
import type { CreateInvoiceDto } from './dto/create-invoice.dto.js';
import type { InvoiceFiltersQueryDto, ListInvoicesQueryDto } from './dto/list-invoices.query.js';
import type { UpdateInvoiceItemDto } from './dto/update-invoice-item.dto.js';
import type { UpdateInvoiceDto } from './dto/update-invoice.dto.js';
import { parseInvoiceNumber } from './invoice-number.js';
import { assertEditable, assertTransition, startOfDay } from './invoice-status.js';
import {
  type InvoiceWithItems,
  toInvoiceDetail,
  toInvoiceSummary,
  toIsoDate,
  toStatusChange,
} from './invoice.mapper.js';
import { fitsMoneyColumn, invoiceTotal, lineAmount, type PricedItem } from './invoice-totals.js';

@Injectable()
export class InvoicesService {
  constructor(
    private readonly invoices: InvoicesRepository,
    private readonly customers: CustomersClient,
  ) {}

  async create(dto: CreateInvoiceDto, caller: Caller): Promise<InvoiceDetail> {
    if (dto.dueDate < dto.issueDate) {
      throw validationError({ dueDate: ['dueDate must be on or after issueDate'] });
    }

    const items = dto.items.map((item) => ({ ...item, amount: lineAmount(item) }));
    const totalAmount = invoiceTotal(dto.items);
    if (!items.every((item) => fitsMoneyColumn(item.amount)) || !fitsMoneyColumn(totalAmount)) {
      throw validationError({ items: ['the invoice total is too large'] });
    }

    const customer = await this.customers.getActiveCustomer(dto.customerId, caller);

    const row = await this.invoices.create({
      customerId: customer.id,
      customerName: customer.name,
      status: InvoiceStatus.DRAFT,
      issueDate: new Date(dto.issueDate),
      dueDate: new Date(dto.dueDate),
      notes: dto.notes ?? null,
      totalAmount,
      createdById: caller.userId,
      items: { create: items },
      // every invoice history starts with its creation
      history: {
        create: { fromStatus: null, toStatus: InvoiceStatus.DRAFT, changedById: caller.userId },
      },
    });
    return toInvoiceDetail(row, new Date());
  }

  async getById(id: string): Promise<InvoiceDetail> {
    return toInvoiceDetail(await this.findOrThrow(id), new Date());
  }

  async update(id: string, dto: UpdateInvoiceDto, caller: Caller): Promise<InvoiceDetail> {
    const current = await this.findOrThrow(id);
    assertEditable(current);

    const issueDate = dto.issueDate ?? toIsoDate(current.issueDate);
    const dueDate = dto.dueDate ?? toIsoDate(current.dueDate);
    if (dueDate < issueDate) {
      throw validationError({ dueDate: ['dueDate must be on or after issueDate'] });
    }

    const data: Prisma.InvoiceUpdateManyMutationInput = {
      ...(dto.issueDate !== undefined && { issueDate: new Date(dto.issueDate) }),
      ...(dto.dueDate !== undefined && { dueDate: new Date(dto.dueDate) }),
      ...(dto.notes !== undefined && { notes: dto.notes }),
    };
    // a new customer is checked again and its current name copied
    if (dto.customerId !== undefined && dto.customerId !== current.customerId) {
      const customer = await this.customers.getActiveCustomer(dto.customerId, caller);
      data.customerId = customer.id;
      data.customerName = customer.name;
    }

    if (Object.keys(data).length > 0 && !(await this.invoices.updateDraft(id, data))) {
      // someone sent or cancelled it between our read and the update
      assertEditable(await this.findOrThrow(id));
    }
    return this.getById(id);
  }

  addItem(invoiceId: string, dto: CreateInvoiceItemDto): Promise<InvoiceDetail> {
    return this.changeItems(invoiceId, async (lock, invoice) => {
      await lock.addItem(invoiceId, { ...dto, amount: lineAmount(dto) });
      return [...invoice.items, dto];
    });
  }

  updateItem(invoiceId: string, itemId: string, dto: UpdateInvoiceItemDto): Promise<InvoiceDetail> {
    return this.changeItems(invoiceId, async (lock, invoice) => {
      const item = findItemOrThrow(invoice, itemId);
      const changed = {
        description: dto.description ?? item.description,
        quantity: dto.quantity ?? item.quantity,
        unitPrice: dto.unitPrice ?? item.unitPrice,
      };
      await lock.updateItem(itemId, { ...changed, amount: lineAmount(changed) });
      return invoice.items.map((other) => (other.id === itemId ? changed : other));
    });
  }

  deleteItem(invoiceId: string, itemId: string): Promise<InvoiceDetail> {
    return this.changeItems(invoiceId, async (lock, invoice) => {
      findItemOrThrow(invoice, itemId);
      await lock.deleteItem(itemId);
      return invoice.items.filter((item) => item.id !== itemId);
    });
  }

  send(id: string, dto: ChangeStatusDto, userId: string): Promise<InvoiceDetail> {
    return this.changeStatus(id, InvoiceStatus.SENT, dto, userId);
  }

  markPaid(id: string, dto: ChangeStatusDto, userId: string): Promise<InvoiceDetail> {
    return this.changeStatus(id, InvoiceStatus.PAID, dto, userId);
  }

  cancel(id: string, dto: ChangeStatusDto, userId: string): Promise<InvoiceDetail> {
    return this.changeStatus(id, InvoiceStatus.CANCELLED, dto, userId);
  }

  async history(id: string): Promise<InvoiceStatusChange[]> {
    const rows = await this.invoices.findHistory(id);
    if (!rows) throw invoiceNotFound();
    return rows.map(toStatusChange);
  }

  async list(query: ListInvoicesQueryDto): Promise<Paginated<InvoiceSummary>> {
    const today = new Date();
    const where = buildWhere(query);
    if (query.status) where.status = query.status;
    // overdue isn't stored, it's SENT + a due date before today; with another status it's empty
    if (query.overdue) where.AND = [overdueWhere(today)];

    const { rows, total } = await this.invoices.findMany({
      where,
      orderBy: { [query.sort]: query.order },
      ...toSkipTake(query),
    });
    return paginate(
      rows.map((row) => toInvoiceSummary(row, today)),
      total,
      query,
    );
  }

  async counts(filters: InvoiceFiltersQueryDto): Promise<InvoiceCounts> {
    const where = buildWhere(filters);
    const [byStatus, overdue] = await Promise.all([
      this.invoices.countByStatus(where),
      this.invoices.count({ ...where, AND: [overdueWhere(new Date())] }),
    ]);

    const counts = { all: 0, DRAFT: 0, SENT: 0, PAID: 0, CANCELLED: 0, overdue };
    for (const { status, count } of byStatus) {
      counts[status] = count;
      counts.all += count;
    }
    return counts;
  }

  // runs one item change on a locked DRAFT invoice and saves the new total with it;
  // anything thrown rolls the whole change back
  private async changeItems(
    invoiceId: string,
    change: (lock: LockedInvoice, invoice: InvoiceWithItems) => Promise<PricedItem[]>,
  ): Promise<InvoiceDetail> {
    const row = await this.invoices.withLock(async (lock) => {
      const invoice = await lock.lock(invoiceId);
      if (!invoice) throw invoiceNotFound();
      assertEditable(invoice);

      const totalAmount = invoiceTotal(await change(lock, invoice));
      if (!fitsMoneyColumn(totalAmount)) {
        throw validationError({ items: ['the invoice total is too large'] });
      }
      await lock.setTotal(invoiceId, totalAmount);
      const saved = await lock.reload(invoiceId);
      if (!saved) throw invoiceNotFound();
      return saved;
    });
    return toInvoiceDetail(row, new Date());
  }

  // the lock makes sure the rules are checked against the status and items as they are now,
  // e.g. an item can't be removed while the invoice is being sent
  private async changeStatus(
    id: string,
    to: InvoiceStatus,
    dto: ChangeStatusDto,
    userId: string,
  ): Promise<InvoiceDetail> {
    const row = await this.invoices.withLock(async (lock) => {
      const invoice = await lock.lock(id);
      if (!invoice) throw invoiceNotFound();
      assertTransition({ status: invoice.status, itemCount: invoice.items.length }, to);

      await lock.changeStatus(id, {
        from: invoice.status,
        to,
        changedById: userId,
        note: dto.note ?? null,
      });
      const saved = await lock.reload(id);
      if (!saved) throw invoiceNotFound();
      return saved;
    });
    return toInvoiceDetail(row, new Date());
  }

  private async findOrThrow(id: string): Promise<InvoiceWithItems> {
    const row = await this.invoices.findById(id);
    if (!row) throw invoiceNotFound();
    return row;
  }
}

function overdueWhere(today: Date): Prisma.InvoiceWhereInput {
  return { status: InvoiceStatus.SENT, dueDate: { lt: new Date(startOfDay(today)) } };
}

function buildWhere(filters: InvoiceFiltersQueryDto): Prisma.InvoiceWhereInput {
  const { search, customerId, issueDateFrom, issueDateTo } = filters;
  const where: Prisma.InvoiceWhereInput = {};

  if (customerId) where.customerId = customerId;
  if (issueDateFrom || issueDateTo) {
    where.issueDate = {
      ...(issueDateFrom && { gte: new Date(issueDateFrom) }),
      ...(issueDateTo && { lte: new Date(issueDateTo) }),
    };
  }
  if (search) {
    const invoiceNo = parseInvoiceNumber(search);
    where.OR = [
      { customerName: { contains: search, mode: 'insensitive' } },
      ...(invoiceNo === undefined ? [] : [{ invoiceNo }]),
    ];
  }
  return where;
}

function findItemOrThrow(invoice: InvoiceWithItems, itemId: string) {
  const item = invoice.items.find((candidate) => candidate.id === itemId);
  if (!item) {
    throw new NotFoundException({
      code: ErrorCode.NOT_FOUND,
      message: 'This invoice has no item with that id',
    });
  }
  return item;
}

function invoiceNotFound(): NotFoundException {
  return new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Invoice not found' });
}

function validationError(details: Record<string, string[]>): BadRequestException {
  return new BadRequestException({
    code: ErrorCode.VALIDATION_FAILED,
    message: 'Validation failed',
    details,
  });
}

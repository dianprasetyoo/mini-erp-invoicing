import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ErrorCode,
  type InvoiceDetail,
  InvoiceStatus,
  type InvoiceSummary,
  type Paginated,
} from '@mini-erp/contracts';
import { paginate, toSkipTake } from '../common/pagination/pagination.js';
import type { Prisma } from '../generated/prisma/client.js';
import { type Caller, CustomersClient } from './customers.client.js';
import { InvoicesRepository } from './invoices.repository.js';
import type { CreateInvoiceDto } from './dto/create-invoice.dto.js';
import type { ListInvoicesQueryDto } from './dto/list-invoices.query.js';
import type { UpdateInvoiceDto } from './dto/update-invoice.dto.js';
import { parseInvoiceNumber } from './invoice-number.js';
import { assertEditable } from './invoice-status.js';
import {
  type InvoiceWithItems,
  toInvoiceDetail,
  toInvoiceSummary,
  toIsoDate,
} from './invoice.mapper.js';
import { fitsMoneyColumn, invoiceTotal, lineAmount } from './invoice-totals.js';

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

  async list(query: ListInvoicesQueryDto): Promise<Paginated<InvoiceSummary>> {
    const { rows, total } = await this.invoices.findMany({
      where: buildWhere(query),
      orderBy: { [query.sort]: query.order },
      ...toSkipTake(query),
    });
    const today = new Date();
    return paginate(
      rows.map((row) => toInvoiceSummary(row, today)),
      total,
      query,
    );
  }

  private async findOrThrow(id: string): Promise<InvoiceWithItems> {
    const row = await this.invoices.findById(id);
    if (!row) {
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Invoice not found' });
    }
    return row;
  }
}

function buildWhere(query: ListInvoicesQueryDto): Prisma.InvoiceWhereInput {
  const { search, status, customerId, issueDateFrom, issueDateTo } = query;
  const where: Prisma.InvoiceWhereInput = {};

  if (status) where.status = status;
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

function validationError(details: Record<string, string[]>): BadRequestException {
  return new BadRequestException({
    code: ErrorCode.VALIDATION_FAILED,
    message: 'Validation failed',
    details,
  });
}

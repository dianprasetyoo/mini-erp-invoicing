import { BadRequestException, Injectable } from '@nestjs/common';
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
import { parseInvoiceNumber } from './invoice-number.js';
import { toInvoiceDetail, toInvoiceSummary } from './invoice.mapper.js';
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

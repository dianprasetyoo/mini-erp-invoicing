import type {
  InvoiceDetail,
  InvoiceItem,
  InvoiceStatusChange,
  InvoiceSummary,
} from '@mini-erp/contracts';
import type {
  Invoice as InvoiceRow,
  InvoiceItem as InvoiceItemRow,
  InvoiceStatusHistory as StatusHistoryRow,
} from '../generated/prisma/client.js';
import { formatInvoiceNumber } from './invoice-number.js';
import { allowedTransitions, isOverdue } from './invoice-status.js';
import { toMoney } from './invoice-totals.js';

export type InvoiceWithItems = InvoiceRow & { items: InvoiceItemRow[] };

// DATE columns come back as midnight UTC, so the first 10 characters are the calendar day
export const toIsoDate = (date: Date): string => date.toISOString().slice(0, 10);

export function toInvoiceSummary(row: InvoiceRow, today: Date): InvoiceSummary {
  return {
    id: row.id,
    invoiceNumber: formatInvoiceNumber(row.invoiceNo),
    customerId: row.customerId,
    customerName: row.customerName,
    status: row.status,
    isOverdue: isOverdue(row.status, row.dueDate, today),
    issueDate: toIsoDate(row.issueDate),
    dueDate: toIsoDate(row.dueDate),
    totalAmount: toMoney(row.totalAmount),
    createdAt: row.createdAt.toISOString(),
  };
}

export function toInvoiceItem(row: InvoiceItemRow): InvoiceItem {
  return {
    id: row.id,
    description: row.description,
    quantity: row.quantity,
    unitPrice: toMoney(row.unitPrice),
    amount: toMoney(row.amount),
  };
}

export function toInvoiceDetail(row: InvoiceWithItems, today: Date): InvoiceDetail {
  return {
    ...toInvoiceSummary(row, today),
    notes: row.notes,
    createdById: row.createdById,
    updatedAt: row.updatedAt.toISOString(),
    items: row.items.map(toInvoiceItem),
    allowedTransitions: allowedTransitions({ status: row.status, itemCount: row.items.length }),
  };
}

export function toStatusChange(row: StatusHistoryRow): InvoiceStatusChange {
  return {
    id: row.id,
    fromStatus: row.fromStatus,
    toStatus: row.toStatus,
    note: row.note,
    changedById: row.changedById,
    changedAt: row.changedAt.toISOString(),
  };
}

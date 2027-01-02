import type { InvoiceStatus } from '../enums/invoice-status.js';
import type { IsoDate, IsoDateTime, Money } from './common.js';

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: Money;
  amount: Money;
}

export interface InvoiceStatusChange {
  id: string;
  fromStatus: InvoiceStatus | null;
  toStatus: InvoiceStatus;
  note: string | null;
  changedById: string;
  changedAt: IsoDateTime;
}

export interface InvoiceSummary {
  id: string;
  // e.g. INV-000123
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  status: InvoiceStatus;
  isOverdue: boolean;
  issueDate: IsoDate;
  dueDate: IsoDate;
  totalAmount: Money;
  createdAt: IsoDateTime;
}

export interface InvoiceDetail extends InvoiceSummary {
  notes: string | null;
  createdById: string;
  updatedAt: IsoDateTime;
  items: InvoiceItem[];
  // lets the UI pick buttons without knowing the transition rules
  allowedTransitions: InvoiceStatus[];
}

// numbers for the status tabs and the sidebar badge; overdue is a subset of SENT
export type InvoiceCounts = Record<InvoiceStatus | 'all' | 'overdue', number>;

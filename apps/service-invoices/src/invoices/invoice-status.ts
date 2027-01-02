import { ConflictException } from '@nestjs/common';
import { ErrorCode, InvoiceStatus } from '@mini-erp/contracts';

// PAID and CANCELLED are final, nothing leaves them
const NEXT_STATUSES: Record<InvoiceStatus, readonly InvoiceStatus[]> = {
  DRAFT: [InvoiceStatus.SENT, InvoiceStatus.CANCELLED],
  SENT: [InvoiceStatus.PAID, InvoiceStatus.CANCELLED],
  PAID: [],
  CANCELLED: [],
};

export interface InvoiceState {
  status: InvoiceStatus;
  itemCount: number;
}

export function allowedTransitions({ status, itemCount }: InvoiceState): InvoiceStatus[] {
  return NEXT_STATUSES[status].filter((to) => !needsItems(status, to) || itemCount > 0);
}

export function assertTransition(invoice: InvoiceState, to: InvoiceStatus): void {
  const { status, itemCount } = invoice;

  if (!NEXT_STATUSES[status].includes(to)) {
    throw new ConflictException({
      code: ErrorCode.INVALID_STATUS_TRANSITION,
      message: `A ${status} invoice cannot be changed to ${to}`,
      details: { from: status, to, allowed: NEXT_STATUSES[status] },
    });
  }

  if (needsItems(status, to) && itemCount === 0) {
    throw new ConflictException({
      code: ErrorCode.INVOICE_HAS_NO_ITEMS,
      message: 'Add at least one item before sending the invoice',
    });
  }
}

export function assertEditable({ status }: Pick<InvoiceState, 'status'>): void {
  if (status !== InvoiceStatus.DRAFT) {
    throw new ConflictException({
      code: ErrorCode.INVOICE_NOT_EDITABLE,
      message: `Only DRAFT invoices can be edited, this one is ${status}`,
    });
  }
}

// overdue isn't stored: a SENT invoice whose due date has passed
export function isOverdue(status: InvoiceStatus, dueDate: Date, today: Date): boolean {
  return status === InvoiceStatus.SENT && startOfDay(dueDate) < startOfDay(today);
}

function needsItems(from: InvoiceStatus, to: InvoiceStatus): boolean {
  return from === InvoiceStatus.DRAFT && to === InvoiceStatus.SENT;
}

// due_date is a DATE column, so compare calendar days (UTC) and ignore the time
export function startOfDay(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

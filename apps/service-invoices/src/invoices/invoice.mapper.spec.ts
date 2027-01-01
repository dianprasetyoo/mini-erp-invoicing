import { describe, expect, it } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { type InvoiceWithItems, toInvoiceDetail, toInvoiceSummary } from './invoice.mapper.js';

const today = new Date('2027-01-10T09:00:00.000Z');

function row(overrides: Partial<InvoiceWithItems> = {}): InvoiceWithItems {
  return {
    id: 'i1',
    invoiceNo: 7,
    customerId: 'c1',
    customerName: 'PT Samudra Logistik',
    status: 'SENT',
    issueDate: new Date('2026-12-01T00:00:00.000Z'),
    dueDate: new Date('2026-12-31T00:00:00.000Z'),
    totalAmount: new Prisma.Decimal('3000000'),
    notes: null,
    createdById: 'u1',
    createdAt: new Date('2026-12-01T03:00:00.000Z'),
    updatedAt: new Date('2026-12-02T03:00:00.000Z'),
    items: [
      {
        id: 'it1',
        invoiceId: 'i1',
        description: 'Sea freight',
        quantity: 2,
        unitPrice: new Prisma.Decimal('1500000'),
        amount: new Prisma.Decimal('3000000'),
      },
    ],
    ...overrides,
  };
}

describe('toInvoiceSummary', () => {
  it('formats the number, dates and money', () => {
    expect(toInvoiceSummary(row(), today)).toEqual({
      id: 'i1',
      invoiceNumber: 'INV-000007',
      customerId: 'c1',
      customerName: 'PT Samudra Logistik',
      status: 'SENT',
      isOverdue: true,
      issueDate: '2026-12-01',
      dueDate: '2026-12-31',
      totalAmount: '3000000.00',
      createdAt: '2026-12-01T03:00:00.000Z',
    });
  });

  it('is not overdue once paid', () => {
    expect(toInvoiceSummary(row({ status: 'PAID' }), today).isOverdue).toBe(false);
  });
});

describe('toInvoiceDetail', () => {
  it('adds items, notes and the next possible statuses', () => {
    const detail = toInvoiceDetail(row(), today);

    expect(detail.items).toEqual([
      {
        id: 'it1',
        description: 'Sea freight',
        quantity: 2,
        unitPrice: '1500000.00',
        amount: '3000000.00',
      },
    ]);
    expect(detail.allowedTransitions).toEqual(['PAID', 'CANCELLED']);
    expect(detail.updatedAt).toBe('2026-12-02T03:00:00.000Z');
  });

  it('does not offer SENT for an empty draft', () => {
    expect(toInvoiceDetail(row({ status: 'DRAFT', items: [] }), today).allowedTransitions).toEqual([
      'CANCELLED',
    ]);
  });
});

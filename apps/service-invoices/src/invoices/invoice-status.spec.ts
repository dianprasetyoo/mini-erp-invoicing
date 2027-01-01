import { ConflictException } from '@nestjs/common';
import { ErrorCode, INVOICE_STATUSES, type InvoiceStatus } from '@mini-erp/contracts';
import { describe, expect, it } from 'vitest';
import {
  allowedTransitions,
  assertEditable,
  assertTransition,
  isOverdue,
} from './invoice-status.js';

function errorCodeOf(run: () => void): string | undefined {
  try {
    run();
    return undefined;
  } catch (error) {
    expect(error).toBeInstanceOf(ConflictException);
    return ((error as ConflictException).getResponse() as { code: string }).code;
  }
}

const allowed: [InvoiceStatus, InvoiceStatus][] = [
  ['DRAFT', 'SENT'],
  ['DRAFT', 'CANCELLED'],
  ['SENT', 'PAID'],
  ['SENT', 'CANCELLED'],
];

describe('assertTransition', () => {
  it.each(allowed)('allows %s -> %s', (from, to) => {
    expect(() => assertTransition({ status: from, itemCount: 1 }, to)).not.toThrow();
  });

  const rejected = INVOICE_STATUSES.flatMap((from) =>
    INVOICE_STATUSES.filter((to) => !allowed.some(([f, t]) => f === from && t === to)).map(
      (to): [InvoiceStatus, InvoiceStatus] => [from, to],
    ),
  );

  it.each(rejected)('rejects %s -> %s', (from, to) => {
    expect(errorCodeOf(() => assertTransition({ status: from, itemCount: 1 }, to))).toBe(
      ErrorCode.INVALID_STATUS_TRANSITION,
    );
  });

  it('needs at least one item to send a draft', () => {
    expect(errorCodeOf(() => assertTransition({ status: 'DRAFT', itemCount: 0 }, 'SENT'))).toBe(
      ErrorCode.INVOICE_HAS_NO_ITEMS,
    );
  });

  it('lets an empty draft be cancelled', () => {
    expect(() => assertTransition({ status: 'DRAFT', itemCount: 0 }, 'CANCELLED')).not.toThrow();
  });

  it('reports the invalid transition before the missing items', () => {
    expect(errorCodeOf(() => assertTransition({ status: 'PAID', itemCount: 0 }, 'SENT'))).toBe(
      ErrorCode.INVALID_STATUS_TRANSITION,
    );
  });
});

describe('allowedTransitions', () => {
  it('lists the next statuses', () => {
    expect(allowedTransitions({ status: 'DRAFT', itemCount: 2 })).toEqual(['SENT', 'CANCELLED']);
    expect(allowedTransitions({ status: 'SENT', itemCount: 2 })).toEqual(['PAID', 'CANCELLED']);
  });

  it('leaves out SENT while the draft has no items', () => {
    expect(allowedTransitions({ status: 'DRAFT', itemCount: 0 })).toEqual(['CANCELLED']);
  });

  it('is empty for final statuses', () => {
    expect(allowedTransitions({ status: 'PAID', itemCount: 1 })).toEqual([]);
    expect(allowedTransitions({ status: 'CANCELLED', itemCount: 1 })).toEqual([]);
  });

  it('agrees with assertTransition for every case', () => {
    for (const status of INVOICE_STATUSES) {
      for (const itemCount of [0, 1]) {
        for (const to of INVOICE_STATUSES) {
          const listed = allowedTransitions({ status, itemCount }).includes(to);
          const passes =
            errorCodeOf(() => assertTransition({ status, itemCount }, to)) === undefined;
          expect(listed, `${status} -> ${to} with ${itemCount} items`).toBe(passes);
        }
      }
    }
  });
});

describe('assertEditable', () => {
  it('allows editing a draft', () => {
    expect(() => assertEditable({ status: 'DRAFT' })).not.toThrow();
  });

  it.each(['SENT', 'PAID', 'CANCELLED'] as const)('blocks editing a %s invoice', (status) => {
    expect(errorCodeOf(() => assertEditable({ status }))).toBe(ErrorCode.INVOICE_NOT_EDITABLE);
  });
});

describe('isOverdue', () => {
  const today = new Date('2027-01-10T15:30:00.000Z');

  it('is overdue when a sent invoice is past its due date', () => {
    expect(isOverdue('SENT', new Date('2027-01-09'), today)).toBe(true);
  });

  it('is not overdue on the due date itself', () => {
    expect(isOverdue('SENT', new Date('2027-01-10'), today)).toBe(false);
  });

  it('is not overdue before the due date', () => {
    expect(isOverdue('SENT', new Date('2027-01-11'), today)).toBe(false);
  });

  it.each(['DRAFT', 'PAID', 'CANCELLED'] as const)('is never overdue when %s', (status) => {
    expect(isOverdue(status, new Date('2026-12-01'), today)).toBe(false);
  });
});

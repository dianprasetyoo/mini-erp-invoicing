import { describe, expect, it } from 'vitest';
import { formatInvoiceNumber, parseInvoiceNumber } from './invoice-number.js';

describe('formatInvoiceNumber', () => {
  it('pads the number to six digits', () => {
    expect(formatInvoiceNumber(1)).toBe('INV-000001');
    expect(formatInvoiceNumber(123)).toBe('INV-000123');
  });

  it('keeps numbers longer than six digits whole', () => {
    expect(formatInvoiceNumber(1234567)).toBe('INV-1234567');
  });
});

describe('parseInvoiceNumber', () => {
  it('reads the formatted number back', () => {
    expect(parseInvoiceNumber(formatInvoiceNumber(42))).toBe(42);
  });

  it('accepts the ways people type it', () => {
    expect(parseInvoiceNumber('inv123')).toBe(123);
    expect(parseInvoiceNumber('INV-123')).toBe(123);
    expect(parseInvoiceNumber('  INV-000007 ')).toBe(7);
  });

  it('ignores text that is not an invoice number', () => {
    expect(parseInvoiceNumber('Samudra')).toBeUndefined();
    expect(parseInvoiceNumber('123')).toBeUndefined();
    expect(parseInvoiceNumber('INV-')).toBeUndefined();
    expect(parseInvoiceNumber('INV-12a')).toBeUndefined();
  });
});

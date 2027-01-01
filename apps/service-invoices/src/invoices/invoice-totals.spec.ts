import { describe, expect, it } from 'vitest';
import { invoiceTotal, lineAmount, toMoney } from './invoice-totals.js';

describe('lineAmount', () => {
  it('multiplies quantity by unit price', () => {
    expect(toMoney(lineAmount({ quantity: 3, unitPrice: '1250000.00' }))).toBe('3750000.00');
  });

  it('has no floating point drift', () => {
    // 0.1 * 3 is 0.30000000000000004 with plain numbers
    expect(toMoney(lineAmount({ quantity: 3, unitPrice: '0.10' }))).toBe('0.30');
  });

  it('rounds half up to cents', () => {
    expect(toMoney(lineAmount({ quantity: 1, unitPrice: '10.005' }))).toBe('10.01');
    expect(toMoney(lineAmount({ quantity: 1, unitPrice: '10.004' }))).toBe('10.00');
  });

  it('handles amounts beyond what a JS number holds exactly', () => {
    expect(toMoney(lineAmount({ quantity: 1000, unitPrice: '99999999999.99' }))).toBe(
      '99999999999990.00',
    );
  });
});

describe('invoiceTotal', () => {
  it('is zero for an invoice without items', () => {
    expect(toMoney(invoiceTotal([]))).toBe('0.00');
  });

  it('adds up every line', () => {
    const total = invoiceTotal([
      { quantity: 2, unitPrice: '1500000.00' },
      { quantity: 1, unitPrice: '750000.50' },
      { quantity: 10, unitPrice: '0.10' },
    ]);

    expect(toMoney(total)).toBe('3750001.50');
  });

  it('sums the rounded lines, so the total matches what the invoice shows', () => {
    // each line shows 0.01, so the total must be 0.03 and not 0.02 (3 x 0.005 = 0.015)
    const total = invoiceTotal([
      { quantity: 1, unitPrice: '0.005' },
      { quantity: 1, unitPrice: '0.005' },
      { quantity: 1, unitPrice: '0.005' },
    ]);

    expect(toMoney(total)).toBe('0.03');
  });
});

describe('toMoney', () => {
  it('always shows two decimals', () => {
    expect(toMoney('1500000')).toBe('1500000.00');
    expect(toMoney(12.5)).toBe('12.50');
  });
});

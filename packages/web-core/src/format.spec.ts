import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatMoneyCompact,
  formatMonth,
  formatMonthShort,
  formatNumber,
} from './format.js';

// Intl puts a no-break space after "Rp"
const plain = (text: string) => text.replace(/\u00a0/g, ' ');

describe('formatMoney', () => {
  it('shows whole rupiah without cents', () => {
    expect(plain(formatMoney('207275000.00'))).toBe('Rp 207.275.000');
  });

  it('shows cents when there are some', () => {
    expect(plain(formatMoney('1500.50'))).toBe('Rp 1.500,50');
  });

  it('stays exact at the size of the money column', () => {
    expect(plain(formatMoney('9999999999999999.99'))).toBe('Rp 9.999.999.999.999.999,99');
  });
});

describe('other formatters', () => {
  it('shortens money for cards', () => {
    expect(plain(formatMoneyCompact('207275000.00'))).toBe('Rp 207,3M');
  });

  it('groups numbers', () => {
    expect(formatNumber(12345)).toBe('12.345');
  });

  it('shows calendar dates as they are, whatever the time zone', () => {
    expect(formatDate('2027-01-31')).toBe('31 Jan 2027');
  });

  it('shows timestamps in Jakarta time', () => {
    expect(plain(formatDateTime('2027-01-02T20:30:00.000Z'))).toBe('3 Jan 2027, 03.30');
  });

  it('names chart months', () => {
    expect(formatMonth('2026-08')).toBe('Aug 2026');
    expect(formatMonth('2026-09')).toBe('Sep 2026');
    expect(formatMonthShort('2027-01')).toBe('Jan');
  });
});

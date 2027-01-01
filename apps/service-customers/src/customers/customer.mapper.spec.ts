import { describe, expect, it } from 'vitest';
import { formatCustomerCode, parseCustomerCode, toCustomer } from './customer.mapper.js';

describe('customer code', () => {
  it('pads the number to five digits', () => {
    expect(formatCustomerCode(12)).toBe('CUST-00012');
    expect(formatCustomerCode(123456)).toBe('CUST-123456');
  });

  it('parses codes typed in different ways', () => {
    expect(parseCustomerCode('CUST-00012')).toBe(12);
    expect(parseCustomerCode('cust12')).toBe(12);
    expect(parseCustomerCode(' CUST-7 ')).toBe(7);
  });

  it('ignores text that is not a code', () => {
    expect(parseCustomerCode('Samudra')).toBeUndefined();
    expect(parseCustomerCode('12')).toBeUndefined();
    expect(parseCustomerCode('CUST-')).toBeUndefined();
  });
});

describe('toCustomer', () => {
  it('formats the code and turns dates into ISO strings', () => {
    const date = new Date('2027-01-01T08:00:00.000Z');
    const customer = toCustomer({
      id: 'c1',
      customerNo: 3,
      name: 'PT Test',
      email: null,
      phone: null,
      address: null,
      archivedAt: null,
      createdAt: date,
      updatedAt: date,
    });

    expect(customer).toEqual({
      id: 'c1',
      customerCode: 'CUST-00003',
      name: 'PT Test',
      email: null,
      phone: null,
      address: null,
      archivedAt: null,
      createdAt: '2027-01-01T08:00:00.000Z',
      updatedAt: '2027-01-01T08:00:00.000Z',
    });
  });
});

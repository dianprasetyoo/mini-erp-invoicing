import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateInvoiceDto } from './create-invoice.dto.js';

const valid = {
  customerId: '01940000-0000-7000-8001-000000000001',
  issueDate: '2027-01-02',
  dueDate: '2027-02-01',
  items: [{ description: 'Sea freight', quantity: 2, unitPrice: '1500000.00' }],
};

function errorsFor(body: Record<string, unknown>): string[] {
  const dto = plainToInstance(CreateInvoiceDto, body);
  const flatten = (errors: ReturnType<typeof validateSync>, parent = ''): string[] =>
    errors.flatMap((e) => [
      ...(e.constraints ? [`${parent}${e.property}`] : []),
      ...flatten(e.children ?? [], `${parent}${e.property}.`),
    ]);
  return flatten(validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }));
}

describe('CreateInvoiceDto', () => {
  it('accepts a normal invoice', () => {
    expect(errorsFor(valid)).toEqual([]);
  });

  it('allows a draft without items', () => {
    const { items: _items, ...withoutItems } = valid;
    expect(errorsFor(withoutItems)).toEqual([]);
    expect(plainToInstance(CreateInvoiceDto, withoutItems).items).toEqual([]);
  });

  it.each(['2027-1-2', '2027-02-30', '02/01/2027', '2027-01-02T00:00:00Z'])(
    'rejects the date %s',
    (issueDate) => {
      expect(errorsFor({ ...valid, issueDate })).toEqual(['issueDate']);
    },
  );

  it.each(['-5.00', '1.234', 'abc', '', '1,500,000'])('rejects the unit price %j', (unitPrice) => {
    expect(errorsFor({ ...valid, items: [{ ...valid.items[0], unitPrice }] })).toEqual([
      'items.0.unitPrice',
    ]);
  });

  it('accepts a unit price sent as a number', () => {
    expect(errorsFor({ ...valid, items: [{ ...valid.items[0], unitPrice: 1500000.5 }] })).toEqual(
      [],
    );
  });

  it.each([0, 1.5, -1])('rejects the quantity %d', (quantity) => {
    expect(errorsFor({ ...valid, items: [{ ...valid.items[0], quantity }] })).toEqual([
      'items.0.quantity',
    ]);
  });

  it('rejects fields the client should not send, like a total', () => {
    expect(errorsFor({ ...valid, totalAmount: '1.00' })).toEqual(['totalAmount']);
  });
});

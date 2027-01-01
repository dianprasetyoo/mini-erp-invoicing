import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UpdateInvoiceDto } from './update-invoice.dto.js';

const errorsFor = (body: Record<string, unknown>) =>
  validateSync(plainToInstance(UpdateInvoiceDto, body), {
    whitelist: true,
    forbidNonWhitelisted: true,
  }).map((e) => e.property);

describe('UpdateInvoiceDto', () => {
  it('accepts an empty body', () => {
    expect(errorsFor({})).toEqual([]);
  });

  it('lets notes be cleared with null or an empty string', () => {
    expect(errorsFor({ notes: null })).toEqual([]);
    expect(plainToInstance(UpdateInvoiceDto, { notes: '  ' }).notes).toBeNull();
  });

  it.each(['customerId', 'issueDate', 'dueDate'])('does not let %s be cleared', (field) => {
    expect(errorsFor({ [field]: null })).toEqual([field]);
  });

  it('does not take items or a status', () => {
    expect(errorsFor({ items: [], status: 'PAID' })).toEqual(['items', 'status']);
  });
});

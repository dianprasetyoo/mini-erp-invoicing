import type { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { readUserPermissions } from './user-permissions.decorator.js';

const requestWith = (value?: string) =>
  ({ header: (name: string) => (name === 'x-user-permissions' ? value : undefined) }) as Request;

describe('readUserPermissions', () => {
  it('splits the comma separated header', () => {
    expect(readUserPermissions(requestWith('invoice.read, customer.read'))).toEqual([
      'invoice.read',
      'customer.read',
    ]);
  });

  it('is empty when the header is missing or blank', () => {
    expect(readUserPermissions(requestWith())).toEqual([]);
    expect(readUserPermissions(requestWith(''))).toEqual([]);
  });
});

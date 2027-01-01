import type { Customer } from '@mini-erp/contracts';
import type { Customer as CustomerRow } from '../generated/prisma/client.js';

const CODE_PREFIX = 'CUST-';

export function formatCustomerCode(customerNo: number): string {
  return `${CODE_PREFIX}${String(customerNo).padStart(5, '0')}`;
}

export function parseCustomerCode(text: string): number | undefined {
  const match = /^CUST-?0*(\d{1,9})$/i.exec(text.trim());
  return match ? Number(match[1]) : undefined;
}

export function toCustomer(row: CustomerRow): Customer {
  return {
    id: row.id,
    customerCode: formatCustomerCode(row.customerNo),
    name: row.name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    archivedAt: row.archivedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

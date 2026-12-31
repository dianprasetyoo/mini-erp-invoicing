export const Permission = {
  CUSTOMER_READ: 'customer.read',
  CUSTOMER_WRITE: 'customer.write',
  CUSTOMER_ARCHIVE: 'customer.archive',
  INVOICE_READ: 'invoice.read',
  INVOICE_WRITE: 'invoice.write',
  // DRAFT -> SENT
  INVOICE_STATUS_SEND: 'invoice.status.send',
  // mark as paid, or cancel
  INVOICE_STATUS_SETTLE: 'invoice.status.settle',
  DASHBOARD_READ: 'dashboard.read',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

export const PERMISSIONS: readonly Permission[] = Object.values(Permission);

import type { InvoiceStatus } from '../enums/invoice-status.js';
import type { Money } from './common.js';
import type { InvoiceSummary } from './invoice.js';

export interface MonthlyRevenue {
  // YYYY-MM
  month: string;
  revenue: Money;
}

// what service-invoices knows; the gateway adds the customer counts
export interface InvoiceStats {
  invoiceCount: number;
  countByStatus: Record<InvoiceStatus, number>;
  // sum of PAID invoices
  revenue: Money;
  // sum of SENT invoices, still to be paid
  outstanding: Money;
  overdue: { count: number; amount: Money };
  // last 6 months, oldest first, by the month the invoice was marked paid
  revenueTrend: MonthlyRevenue[];
  recentInvoices: InvoiceSummary[];
}

export interface CustomerCount {
  active: number;
  archived: number;
}

export interface DashboardSummary extends InvoiceStats {
  customers: CustomerCount;
}

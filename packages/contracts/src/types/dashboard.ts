import type { InvoiceStatus } from '../enums/invoice-status.js';
import type { Money } from './common.js';
import type { InvoiceSummary } from './invoice.js';

export interface MonthlyRevenue {
  // YYYY-MM
  month: string;
  revenue: Money;
}

export type OverdueAgeBucket = '1-30' | '31-60' | '61+';

export interface OverdueAging {
  // days past the due date
  bucket: OverdueAgeBucket;
  count: number;
  amount: Money;
}

export interface TopCustomer {
  customerId: string;
  // name on their most recent paid invoice
  customerName: string;
  paidInvoiceCount: number;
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
  // aging always lists all three buckets, oldest debt last
  overdue: { count: number; amount: Money; aging: OverdueAging[] };
  // last 6 months, oldest first, by the month the invoice was marked paid
  revenueTrend: MonthlyRevenue[];
  recentInvoices: InvoiceSummary[];
  // top 5 by PAID revenue
  topCustomers: TopCustomer[];
}

export interface CustomerCount {
  active: number;
  archived: number;
}

export interface DashboardSummary extends InvoiceStats {
  customers: CustomerCount;
}

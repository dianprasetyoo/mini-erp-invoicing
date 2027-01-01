import { Injectable } from '@nestjs/common';
import type {
  AccessTokenPayload,
  CustomerCount,
  DashboardSummary,
  InvoiceStats,
} from '@mini-erp/contracts';
import { ProxyService } from '../proxy/proxy.service.js';

@Injectable()
export class DashboardService {
  constructor(private readonly proxy: ProxyService) {}

  // each service checks the user's permission itself: dashboard.read for the invoice stats,
  // customer.read for the customer count
  async summary(user: AccessTokenPayload): Promise<{ status: number; body: string }> {
    const [invoices, customers] = await Promise.all([
      this.proxy.request('invoices', '/stats/summary', { user }),
      this.proxy.request('customers', '/customers/count', { user }),
    ]);

    // pass the first refusal on as the service sent it, e.g. a 403 with the missing permission
    const failed = [invoices, customers].find((response) => response.status !== 200);
    if (failed) return failed;

    const summary: DashboardSummary = {
      ...(JSON.parse(invoices.body) as InvoiceStats),
      customers: JSON.parse(customers.body) as CustomerCount,
    };
    return { status: 200, body: JSON.stringify(summary) };
  }
}

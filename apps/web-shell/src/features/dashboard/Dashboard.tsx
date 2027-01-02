import type { DashboardSummary } from '@mini-erp/contracts';
import { ApiError } from '@mini-erp/web-core/api';
import { EmptyState } from '@mini-erp/ui';
import { getDashboardSummary } from './get-summary';
import { OverdueAging } from './OverdueAging';
import { RecentInvoices } from './RecentInvoices';
import { RevenueChart } from './RevenueChart';
import { StatusBreakdown } from './StatusBreakdown';
import { SummaryStrip } from './SummaryStrip';
import { TopCustomers } from './TopCustomers';

export async function Dashboard() {
  let summary: DashboardSummary;
  try {
    summary = await getDashboardSummary();
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) {
      return (
        <EmptyState
          title="The dashboard isn't available for your role"
          description="Ask an administrator for access, or use the menu to open customers or invoices."
        />
      );
    }
    throw error;
  }

  return (
    <div className="space-y-6">
      <SummaryStrip summary={summary} />
      {/* min-w-0 keeps the invoice table from stretching its column on small screens */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <RevenueChart trend={summary.revenueTrend} />
        </div>
        <div className="min-w-0">
          <StatusBreakdown stats={summary} />
        </div>
      </div>
      <RecentInvoices invoices={summary.recentInvoices} />
      <div className="grid gap-6 md:grid-cols-2">
        <OverdueAging overdue={summary.overdue} />
        <TopCustomers customers={summary.topCustomers} />
      </div>
    </div>
  );
}

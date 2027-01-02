import type { DashboardSummary } from '@mini-erp/contracts';
import { cn } from '@mini-erp/ui';
import { formatMoney, formatNumber } from '@mini-erp/web-core/format';
import { zonePaths } from '@mini-erp/web-core/zones';

interface FigureProps {
  label: string;
  value: string;
  note: string;
  href: string;
  alert?: boolean;
}

function Figure({ label, value, note, href, alert = false }: FigureProps) {
  return (
    <a href={href} className="group block bg-white px-5 py-4 transition-colors hover:bg-gray-50">
      <p className="flex items-center gap-2 text-sm text-gray-500">
        {alert && <span aria-hidden className="size-1.5 rounded-full bg-accent-500" />}
        {label}
      </p>
      <p
        className={cn(
          'mt-2 text-2xl font-semibold tracking-tight tabular-nums',
          alert ? 'text-red-700' : 'text-gray-900',
        )}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-gray-500">{note}</p>
    </a>
  );
}

export function SummaryStrip({ summary }: { summary: DashboardSummary }) {
  const { countByStatus, overdue, customers } = summary;

  return (
    // the 1px gap over a gray background draws the dividers, so they line up at every breakpoint
    <section
      aria-label="Summary"
      className="grid gap-px overflow-hidden rounded-card border border-gray-200 bg-gray-200 shadow-xs sm:grid-cols-2 xl:grid-cols-4"
    >
      <Figure
        label="Revenue collected"
        value={formatMoney(summary.revenue)}
        note={`From ${formatNumber(countByStatus.PAID)} paid invoices`}
        href={`${zonePaths.invoices}?status=PAID`}
      />
      <Figure
        label="Waiting for payment"
        value={formatMoney(summary.outstanding)}
        note={`${formatNumber(countByStatus.SENT)} sent invoices`}
        href={`${zonePaths.invoices}?status=SENT`}
      />
      <Figure
        label="Overdue"
        value={formatMoney(overdue.amount)}
        note={
          overdue.count > 0
            ? `${formatNumber(overdue.count)} past their due date`
            : 'Nothing past its due date'
        }
        href={`${zonePaths.invoices}?overdue=true`}
        alert={overdue.count > 0}
      />
      <Figure
        label="Active customers"
        value={formatNumber(customers.active)}
        note={`${formatNumber(customers.archived)} archived`}
        href={zonePaths.customers}
      />
    </section>
  );
}

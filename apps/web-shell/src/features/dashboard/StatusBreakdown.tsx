import { INVOICE_STATUSES, type InvoiceStats } from '@mini-erp/contracts';
import { Card, CardHeader } from '@mini-erp/ui';
import { formatNumber } from '@mini-erp/web-core/format';
import { invoiceStatusLabel } from '@mini-erp/web-core/invoice-status-badge';
import { zonePaths } from '@mini-erp/web-core/zones';
import { share } from './scale';

export function StatusBreakdown({ stats }: { stats: InvoiceStats }) {
  const { invoiceCount, countByStatus, overdue } = stats;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Invoices by status"
        description={`${formatNumber(invoiceCount)} invoices in total`}
      />
      <ul className="flex flex-1 flex-col divide-y divide-gray-100">
        {INVOICE_STATUSES.map((status) => {
          const count = countByStatus[status];
          return (
            <li key={status} className="flex flex-1">
              <a
                href={`${zonePaths.invoices}?status=${status}`}
                className="flex flex-1 flex-col justify-center px-5 py-3 hover:bg-gray-50"
              >
                <span className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium text-gray-800">
                    {invoiceStatusLabel(status)}
                    {status === 'SENT' && overdue.count > 0 && (
                      <span className="ml-2 text-xs font-normal text-red-700">
                        {formatNumber(overdue.count)} overdue
                      </span>
                    )}
                  </span>
                  <span className="text-gray-900 tabular-nums">
                    {formatNumber(count)}
                    <span className="ml-2 inline-block w-9 text-right text-xs text-gray-400">
                      {Math.round(share(count, invoiceCount))}%
                    </span>
                  </span>
                </span>
                <span className="mt-2 block h-1.5 rounded-full bg-gray-100">
                  <span
                    className="block h-full rounded-full bg-brand-600"
                    style={{ width: `${share(count, invoiceCount)}%` }}
                  />
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

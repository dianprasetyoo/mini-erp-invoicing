import type { OverdueAgeBucket, OverdueAging as Aging } from '@mini-erp/contracts';
import { Card, CardHeader } from '@mini-erp/ui';
import { formatMoney, formatNumber } from '@mini-erp/web-core/format';
import { zonePaths } from '@mini-erp/web-core/zones';
import { share } from './scale';

// darker red the longer the money has been late
const bucketLook: Record<OverdueAgeBucket, { label: string; bar: string }> = {
  '1-30': { label: '1–30 days late', bar: 'bg-red-300' },
  '31-60': { label: '31–60 days late', bar: 'bg-red-500' },
  '61+': { label: 'Over 60 days late', bar: 'bg-red-700' },
};

const invoices = (count: number) =>
  `${formatNumber(count)} ${count === 1 ? 'invoice' : 'invoices'}`;

export function OverdueAging({
  overdue,
}: {
  overdue: { count: number; amount: string; aging: Aging[] };
}) {
  const total = Number(overdue.amount);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Overdue by age"
        description="Sent invoices past their due date"
        action={
          overdue.count > 0 && (
            <a
              href={`${zonePaths.invoices}?overdue=true`}
              className="text-sm font-medium text-brand-600 hover:text-brand-800"
            >
              View all
            </a>
          )
        }
      />
      {overdue.count === 0 ? (
        <p className="flex flex-1 items-center justify-center px-5 py-10 text-sm text-gray-500">
          No sent invoice is past its due date.
        </p>
      ) : (
        <ul className="flex flex-1 flex-col divide-y divide-gray-100">
          {overdue.aging.map((row) => (
            <li key={row.bucket} className="flex flex-1 flex-col justify-center px-5 py-3">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-gray-800">{bucketLook[row.bucket].label}</span>
                <span
                  className={`font-medium tabular-nums ${row.count > 0 ? 'text-gray-900' : 'text-gray-400'}`}
                >
                  {formatMoney(row.amount)}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-gray-500">{invoices(row.count)}</p>
              <div className="mt-2 h-1.5 rounded-full bg-gray-100">
                <div
                  className={`h-full rounded-full ${bucketLook[row.bucket].bar}`}
                  style={{ width: `${share(Number(row.amount), total)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

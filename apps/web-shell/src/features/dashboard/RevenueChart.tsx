import type { MonthlyRevenue } from '@mini-erp/contracts';
import { Card, CardHeader } from '@mini-erp/ui';
import {
  formatMoney,
  formatMoneyCompact,
  formatMonth,
  formatMonthShort,
} from '@mini-erp/web-core/format';
import { niceCeil, share } from './scale';

const TICKS = [1, 0.75, 0.5, 0.25, 0];

export function RevenueChart({ trend }: { trend: MonthlyRevenue[] }) {
  const values = trend.map((point) => Number(point.revenue));
  const top = niceCeil(Math.max(...values, 0));
  const total = values.reduce((sum, value) => sum + value, 0);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Revenue by month"
        description={`Paid invoices, last ${trend.length} months`}
        action={
          <div className="sm:text-right">
            <p className="text-xs text-gray-500">Total</p>
            <p className="text-base font-semibold text-gray-900 tabular-nums">
              {formatMoney(String(total))}
            </p>
          </div>
        }
      />

      <div className="flex flex-1 flex-col px-5 pt-5 pb-4">
        <div className="grid min-h-64 flex-1 grid-cols-[3.5rem_1fr] grid-rows-[1fr_auto] gap-x-3">
          <div aria-hidden className="relative">
            {TICKS.map((tick) => (
              <span
                key={tick}
                className="absolute right-0 translate-y-1/2 text-[11px] text-gray-400 tabular-nums"
                style={{ bottom: `${tick * 100}%` }}
              >
                {formatMoneyCompact(String(top * tick))}
              </span>
            ))}
          </div>

          <div className="relative">
            {TICKS.map((tick) => (
              <span
                key={tick}
                aria-hidden
                className={`absolute inset-x-0 h-px ${tick === 0 ? 'bg-gray-300' : 'bg-gray-100'}`}
                style={{ bottom: `${tick * 100}%` }}
              />
            ))}

            <ul aria-hidden className="absolute inset-0 grid grid-cols-6">
              {trend.map((point, i) => {
                const height = share(values[i] ?? 0, top);
                const current = i === trend.length - 1;
                return (
                  <li
                    key={point.month}
                    className="group relative flex items-end justify-center px-[18%]"
                  >
                    <span
                      className="w-full rounded-t-[4px] bg-brand-600 transition-colors group-hover:bg-brand-500"
                      style={{ height: `${height}%` }}
                    />
                    <span
                      className="pointer-events-none absolute left-1/2 z-10 mb-2 -translate-x-1/2 rounded-md bg-gray-900 px-2.5 py-1.5 text-xs whitespace-nowrap text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
                      style={{ bottom: `${height}%` }}
                    >
                      <span className="block text-gray-300">
                        {formatMonth(point.month)}
                        {current && ' · so far'}
                      </span>
                      <span className="block font-medium tabular-nums">
                        {formatMoney(point.revenue)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div />
          <ul aria-hidden className="mt-2 grid grid-cols-6">
            {trend.map((point, i) => {
              const year = point.month.slice(0, 4);
              const newYear = i === 0 || trend[i - 1]?.month.slice(0, 4) !== year;
              return (
                <li key={point.month} className="text-center text-xs leading-tight">
                  <span className="block text-gray-600">{formatMonthShort(point.month)}</span>
                  <span className="block text-[11px] text-gray-400">
                    {newYear ? year : '\u00a0'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <table className="sr-only">
          <caption>Revenue by month</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {trend.map((point) => (
              <tr key={point.month}>
                <td>{formatMonth(point.month)}</td>
                <td>{formatMoney(point.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

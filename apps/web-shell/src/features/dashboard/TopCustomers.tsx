import type { TopCustomer } from '@mini-erp/contracts';
import { Card, CardHeader } from '@mini-erp/ui';
import { formatMoney, formatNumber } from '@mini-erp/web-core/format';
import { customerPath } from '@mini-erp/web-core/zones';

export function TopCustomers({ customers }: { customers: TopCustomer[] }) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="Top customers" description="By revenue from paid invoices" />
      {customers.length === 0 ? (
        <p className="flex flex-1 items-center justify-center px-5 py-10 text-sm text-gray-500">
          No invoice has been paid yet.
        </p>
      ) : (
        <ol className="flex flex-1 flex-col divide-y divide-gray-100">
          {customers.map((customer, i) => (
            <li
              key={customer.customerId}
              className="flex flex-1 items-center gap-3 px-5 py-3 text-sm"
            >
              <span className="w-4 shrink-0 text-xs text-gray-400 tabular-nums">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <a
                  href={customerPath(customer.customerId)}
                  className="block truncate font-medium text-gray-800 hover:text-brand-600"
                >
                  {customer.customerName}
                </a>
                <p className="text-xs text-gray-500">
                  {formatNumber(customer.paidInvoiceCount)} paid{' '}
                  {customer.paidInvoiceCount === 1 ? 'invoice' : 'invoices'}
                </p>
              </div>
              <span className="shrink-0 text-gray-900 tabular-nums">
                {formatMoney(customer.revenue)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

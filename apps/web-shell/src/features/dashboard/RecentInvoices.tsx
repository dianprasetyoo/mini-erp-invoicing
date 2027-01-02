import type { InvoiceSummary } from '@mini-erp/contracts';
import {
  Card,
  CardHeader,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@mini-erp/ui';
import { formatDate, formatMoney } from '@mini-erp/web-core/format';
import { InvoiceStatusBadge } from '@mini-erp/web-core/invoice-status-badge';
import { invoicePath, zonePaths } from '@mini-erp/web-core/zones';

export function RecentInvoices({ invoices }: { invoices: InvoiceSummary[] }) {
  return (
    <Card>
      <CardHeader
        title="Recent invoices"
        action={
          <a
            href={zonePaths.invoices}
            className="text-sm font-medium text-brand-600 hover:text-brand-800"
          >
            All invoices
          </a>
        }
      />
      {invoices.length === 0 ? (
        <EmptyState title="No invoices yet" description="Invoices you create show up here." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Invoice</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Issued</TableHead>
              <TableHead>Due</TableHead>
              <TableHead align="right">Amount</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((invoice) => (
              <TableRow key={invoice.id}>
                <TableCell className="whitespace-nowrap">
                  <a
                    href={invoicePath(invoice.id)}
                    className="font-medium text-brand-600 tabular-nums hover:text-brand-800"
                  >
                    {invoice.invoiceNumber}
                  </a>
                </TableCell>
                <TableCell className="max-w-64 truncate">{invoice.customerName}</TableCell>
                <TableCell className="whitespace-nowrap">{formatDate(invoice.issueDate)}</TableCell>
                <TableCell
                  className={`whitespace-nowrap ${invoice.isOverdue ? 'text-red-700' : ''}`}
                >
                  {formatDate(invoice.dueDate)}
                </TableCell>
                <TableCell align="right" className="whitespace-nowrap text-gray-900">
                  {formatMoney(invoice.totalAmount)}
                </TableCell>
                <TableCell>
                  <InvoiceStatusBadge status={invoice.status} isOverdue={invoice.isOverdue} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}

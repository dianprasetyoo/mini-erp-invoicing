import type { Customer } from '@mini-erp/contracts';
import { Badge, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@mini-erp/ui';
import { formatDate } from '@mini-erp/web-core/format';

export function CustomerTable({ customers }: { customers: Customer[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>Code</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Added</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {customers.map((customer) => (
          <TableRow key={customer.id} className={customer.archivedAt ? 'text-gray-400' : undefined}>
            <TableCell className="whitespace-nowrap text-gray-500 tabular-nums">
              {customer.customerCode}
            </TableCell>
            <TableCell className="max-w-72">
              <span className="flex items-center gap-2">
                <span
                  className={`truncate font-medium ${customer.archivedAt ? 'text-gray-500' : 'text-gray-900'}`}
                >
                  {customer.name}
                </span>
                {customer.archivedAt && <Badge>Archived</Badge>}
              </span>
            </TableCell>
            <TableCell className="max-w-64 truncate">{customer.email ?? '—'}</TableCell>
            <TableCell className="whitespace-nowrap">{customer.phone ?? '—'}</TableCell>
            <TableCell className="whitespace-nowrap">{formatDate(customer.createdAt)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

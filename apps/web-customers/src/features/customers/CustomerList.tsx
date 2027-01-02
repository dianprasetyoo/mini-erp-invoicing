import { Card, EmptyState, Pagination, UsersIcon } from '@mini-erp/ui';
import { formatNumber } from '@mini-erp/web-core/format';
import Link from 'next/link';
import { CustomerFilters } from './CustomerFilters';
import { CustomerTable } from './CustomerTable';
import { getCustomers } from './get-customers';
import { type CustomerListParams, listHref } from './list-params';

export async function CustomerList({ params }: { params: CustomerListParams }) {
  const { data, meta } = await getCustomers(params);
  const filtered = params.search !== '';

  return (
    <Card>
      <CustomerFilters params={params} />

      {data.length > 0 ? (
        <>
          <p className="px-5 pt-3 pb-1 text-xs text-gray-500">
            {filtered
              ? `${formatNumber(meta.total)} ${meta.total === 1 ? 'match' : 'matches'} for “${params.search}”`
              : `${formatNumber(meta.total)} ${meta.total === 1 ? 'customer' : 'customers'}`}
          </p>
          <CustomerTable customers={data} />
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            hrefFor={(page) => listHref(params, { page })}
            className="border-t border-gray-100"
          />
        </>
      ) : meta.total > 0 ? (
        // a page number past the end, e.g. from an old link
        <EmptyState
          title="This page is empty"
          description={
            <Link href={listHref(params, { page: 1 })} className="text-brand-600 hover:underline">
              Go to the first page
            </Link>
          }
        />
      ) : filtered ? (
        <EmptyState
          title={`No customer matches “${params.search}”`}
          description={
            <>
              Try part of the name, the email or a code like{' '}
              <span className="whitespace-nowrap">CUST-00012</span>.
            </>
          }
        />
      ) : (
        <EmptyState
          icon={<UsersIcon />}
          title="No customers yet"
          description="Customers you add show up here."
        />
      )}
    </Card>
  );
}

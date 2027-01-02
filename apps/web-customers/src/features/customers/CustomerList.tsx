'use client';

import { Button, Card, cn, EmptyState, Pagination, UsersIcon } from '@mini-erp/ui';
import { formatNumber } from '@mini-erp/web-core/format';
import { CustomerFilters } from './CustomerFilters';
import { CustomerTable } from './CustomerTable';
import { listQuery } from './list-params';
import { useCustomerList } from './use-customer-list';

export function CustomerList() {
  const { params, query, navigate } = useCustomerList();
  const { data, isError, isFetching, refetch } = query;
  const filtered = params.search !== '';

  return (
    <Card>
      <CustomerFilters params={params} onChange={navigate} />

      {!data && isError ? (
        <EmptyState
          title="The customers couldn't be loaded"
          description="The server didn't answer in time."
          action={<Button onClick={() => void refetch()}>Try again</Button>}
        />
      ) : !data ? null : data.data.length > 0 ? (
        <div
          aria-busy={isFetching}
          className={cn('transition-opacity', isFetching && 'opacity-60')}
        >
          <p className="px-5 pt-3 pb-1 text-xs text-gray-500">
            {filtered
              ? `${formatNumber(data.meta.total)} ${data.meta.total === 1 ? 'match' : 'matches'} for “${params.search}”`
              : `${formatNumber(data.meta.total)} ${data.meta.total === 1 ? 'customer' : 'customers'}`}
          </p>
          <CustomerTable customers={data.data} />
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            hrefFor={(page) => `/${listQuery(params, { page })}`}
            onNavigate={(page) => navigate({ page })}
            className="border-t border-gray-100"
          />
        </div>
      ) : data.meta.total > 0 ? (
        // a page number past the end, e.g. from an old link
        <EmptyState
          title="This page is empty"
          action={
            <Button variant="secondary" onClick={() => navigate({ page: 1 })}>
              Go to the first page
            </Button>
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

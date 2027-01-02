import { getQueryClient } from '@mini-erp/web-core/query';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { CustomerList } from '@/features/customers/CustomerList';
import { getCustomers } from '@/features/customers/get-customers';
import { customerListKey, parseListParams } from '@/features/customers/list-params';

export const metadata: Metadata = { title: 'Customers' };

// the first page is fetched here so it arrives with data; after that the browser takes over
export default async function CustomersPage({ searchParams }: PageProps<'/'>) {
  const params = parseListParams(await searchParams);
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery({
    queryKey: customerListKey(params),
    queryFn: () => getCustomers(params),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CustomerList />
    </HydrationBoundary>
  );
}

import type { Metadata } from 'next';
import { CustomerList } from '@/features/customers/CustomerList';
import { parseListParams } from '@/features/customers/list-params';

export const metadata: Metadata = { title: 'Customers' };

export default async function CustomersPage({ searchParams }: PageProps<'/'>) {
  return <CustomerList params={parseListParams(await searchParams)} />;
}

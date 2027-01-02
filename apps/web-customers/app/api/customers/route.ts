import { routeJson } from '@mini-erp/web-core/api';
import type { NextRequest } from 'next/server';
import { getCustomers } from '@/features/customers/get-customers';
import { parseListParams } from '@/features/customers/list-params';

// what the customer list's useQuery calls; the browser never talks to the gateway itself
export function GET(request: NextRequest) {
  const params = parseListParams(Object.fromEntries(request.nextUrl.searchParams.entries()));
  return routeJson(() => getCustomers(params));
}

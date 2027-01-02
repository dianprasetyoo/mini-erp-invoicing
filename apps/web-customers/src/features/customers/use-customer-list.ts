'use client';

import type { Customer, Paginated } from '@mini-erp/contracts';
import { fetchJson } from '@mini-erp/web-core/query';
import { zonePaths } from '@mini-erp/web-core/zones';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import {
  type CustomerListParams,
  customerListKey,
  customerListUrl,
  listQuery,
  parseListParams,
} from './list-params';

export function useCustomerList() {
  const searchParams = useSearchParams();
  const params = useMemo(
    () => parseListParams(Object.fromEntries(searchParams.entries())),
    [searchParams],
  );

  const query = useQuery({
    queryKey: customerListKey(params),
    queryFn: ({ signal }) => fetchJson<Paginated<Customer>>(customerListUrl(params), signal),
    // keeps the old rows on screen while the next page or filter loads
    placeholderData: keepPreviousData,
  });

  // pushState instead of router.push: Next still updates useSearchParams, but skips the server
  // render, so the only request is useQuery's JSON call
  const navigate = useCallback(
    (changes: Partial<CustomerListParams>) => {
      window.history.pushState(null, '', `${zonePaths.customers}${listQuery(params, changes)}`);
    },
    [params],
  );

  return { params, query, navigate };
}

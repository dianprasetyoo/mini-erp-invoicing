import { toQueryString } from '@mini-erp/web-core/query-string';
import { zonePaths } from '@mini-erp/web-core/zones';
import { z } from 'zod';

export const SORT_OPTIONS = {
  newest: { label: 'Newest first', sort: 'createdAt', order: 'desc' },
  name: { label: 'Name A–Z', sort: 'name', order: 'asc' },
  code: { label: 'Customer code', sort: 'customerNo', order: 'asc' },
} as const;

type SortOption = keyof typeof SORT_OPTIONS;

// anything odd in the URL falls back to the default instead of turning into a 400 from the API
const schema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  search: z.string().trim().max(100).catch(''),
  sort: z.enum(Object.keys(SORT_OPTIONS) as [SortOption, ...SortOption[]]).catch('newest'),
  archived: z
    .literal('1')
    .transform(() => true)
    .catch(false),
});

export type CustomerListParams = z.infer<typeof schema>;

type RawSearchParams = Record<string, string | string[] | undefined>;

export function parseListParams(raw: RawSearchParams): CustomerListParams {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  return schema.parse({
    page: first(raw.page),
    search: first(raw.search) ?? '',
    sort: first(raw.sort),
    archived: first(raw.archived),
  });
}

// the query string of this list with some params changed; defaults are left out to keep it short
export function listQuery(
  params: CustomerListParams,
  changes: Partial<CustomerListParams> = {},
): string {
  const next = { ...params, ...changes };
  return toQueryString({
    search: next.search,
    sort: next.sort === 'newest' ? undefined : next.sort,
    archived: next.archived ? '1' : undefined,
    page: next.page > 1 ? next.page : undefined,
  });
}

// the server prefetch and the browser's useQuery must use the same key to share the cache
export const customerListKey = (params: CustomerListParams) => ['customers', 'list', params];

// the zone's own route handler; fetch doesn't add the basePath the way <Link> does
export const customerListUrl = (params: CustomerListParams) =>
  `${zonePaths.customers}/api/customers${listQuery(params)}`;

export function gatewayQuery(params: CustomerListParams): string {
  const { sort, order } = SORT_OPTIONS[params.sort];
  return toQueryString({
    page: params.page,
    search: params.search,
    sort,
    order,
    includeArchived: params.archived || undefined,
  });
}

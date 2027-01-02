// kept apart from list-params, which pulls in the server-only API client; the filters are a client component
export const SORT_OPTIONS = {
  newest: { label: 'Newest first', sort: 'createdAt', order: 'desc' },
  name: { label: 'Name A–Z', sort: 'name', order: 'asc' },
  code: { label: 'Customer code', sort: 'customerNo', order: 'asc' },
} as const;

export type SortOption = keyof typeof SORT_OPTIONS;

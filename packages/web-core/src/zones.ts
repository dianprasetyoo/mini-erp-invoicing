// every zone is served under one origin (web-shell rewrites to the others), so paths are enough;
// links between zones must be plain <a> tags, a client-side <Link> can't leave its own app
export const zonePaths = {
  dashboard: '/',
  login: '/login',
  customers: '/customers',
  invoices: '/invoices',
} as const;

export const customerPath = (id: string) => `${zonePaths.customers}/${id}`;
export const invoicePath = (id: string) => `${zonePaths.invoices}/${id}`;

// where to go after login; only our own paths, so ?next=https://evil.example can't redirect out
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return zonePaths.dashboard;
  }
  return next;
}

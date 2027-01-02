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

// the only place the web packages read process.env. No 'server-only' here: the zones' proxy.ts
// imports this too, and GATEWAY_URL has no NEXT_PUBLIC_ prefix, so it never reaches the browser
export function gatewayUrl(): string {
  const url = process.env.GATEWAY_URL;
  if (!url) throw new Error('GATEWAY_URL is not set, e.g. http://localhost:4000/api/v1');
  return url.replace(/\/+$/, '');
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

// the login page lists the seeded accounts so reviewers can sign in without reading the seed
export function showDemoAccounts(): boolean {
  return process.env.SHOW_DEMO_ACCOUNTS === 'true';
}

import { authProxy } from '@mini-erp/web-core/proxy';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  return authProxy(request, { publicPaths: ['/login', '/logout'] });
}

export const config = {
  // /customers and /invoices are left to their own zones' proxy, otherwise a refresh would run
  // twice per request and the second would be spending an already rotated refresh token.
  // brand/ holds the logo, which the login page shows before anyone is signed in
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|brand/|customers(?:/|$)|invoices(?:/|$)).*)',
  ],
};

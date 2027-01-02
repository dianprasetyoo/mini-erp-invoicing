import { authProxy } from '@mini-erp/web-core/proxy';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  return authProxy(request);
}

// Next puts the basePath in front of each entry, and '/(...)' alone would miss /customers itself
export const config = {
  matcher: ['/', '/((?!_next/static|_next/image|favicon\\.ico).*)'],
};

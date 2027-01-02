import { clearAuthCookies, readAuthCookies } from '@mini-erp/web-core/auth-cookies';
import { zonePaths } from '@mini-erp/web-core/zones';
import { type NextRequest, NextResponse } from 'next/server';
import { revokeSession } from '@/features/auth/revoke-session';

// POST only, so a link or an <img src="/logout"> can't sign anyone out; every zone's logout
// button is a plain form posting here, and SameSite=Lax keeps other sites' forms out
export async function POST(request: NextRequest) {
  const { accessToken, refreshToken } = readAuthCookies(request.cookies);
  await revokeSession(accessToken, refreshToken);

  const response = NextResponse.redirect(new URL(zonePaths.login, request.nextUrl.origin), 303);
  clearAuthCookies(response.cookies);
  return response;
}

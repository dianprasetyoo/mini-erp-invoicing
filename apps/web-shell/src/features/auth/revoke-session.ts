import 'server-only';
import type { RefreshedTokens } from '@mini-erp/contracts';
import { ApiError, gatewayRequest } from '@mini-erp/web-core/api';

const logout = (accessToken: string, refreshToken: string) =>
  gatewayRequest<void>('/auth/logout', {
    method: 'POST',
    accessToken,
    body: { refreshToken },
    cache: 'no-store',
  });

// the gateway wants a valid access token to log out; after 15 idle minutes it has expired,
// so refresh once and try again instead of leaving the session alive for its 7 days
export async function revokeSession(accessToken?: string, refreshToken?: string): Promise<void> {
  if (!refreshToken) return;
  try {
    if (!accessToken) throw new ApiError({ statusCode: 401, code: 'UNAUTHORIZED', message: '' });
    await logout(accessToken, refreshToken);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) return;
    try {
      const tokens = await gatewayRequest<RefreshedTokens>('/auth/refresh', {
        method: 'POST',
        body: { refreshToken },
        cache: 'no-store',
      });
      await logout(tokens.accessToken, tokens.refreshToken ?? refreshToken);
    } catch {
      // the session is already gone or the gateway is down; the cookies get cleared either way
    }
  }
}

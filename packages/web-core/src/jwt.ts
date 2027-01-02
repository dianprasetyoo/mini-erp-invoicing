import type { AccessTokenPayload } from '@mini-erp/contracts';

export interface DecodedAccessToken extends AccessTokenPayload {
  // seconds since epoch
  exp: number;
}

// reads the payload without checking the signature: only the gateway verifies tokens, the web
// uses this just to see when to refresh and which buttons to show
export function decodeAccessToken(token: string): DecodedAccessToken | null {
  const payload = token.split('.')[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes)) as Partial<DecodedAccessToken>;
    if (typeof data.sub !== 'string' || typeof data.exp !== 'number') return null;
    return { ...data, permissions: data.permissions ?? [] } as DecodedAccessToken;
  } catch {
    return null;
  }
}

export function expiresWithin(
  token: DecodedAccessToken,
  seconds: number,
  now = Date.now(),
): boolean {
  return token.exp * 1000 - now <= seconds * 1000;
}

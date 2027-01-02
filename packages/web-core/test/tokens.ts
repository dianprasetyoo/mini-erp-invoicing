const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

// a token with a fake signature; the web never checks signatures, only the gateway does
export function fakeAccessToken(claims: { exp: number; permissions?: string[] }): string {
  return [
    base64url({ alg: 'HS256', typ: 'JWT' }),
    base64url({ sub: 'u1', sid: 's1', role: 'ADMIN', permissions: [], ...claims }),
    'signature',
  ].join('.');
}

export const inSeconds = (seconds: number) => Math.floor(Date.now() / 1000) + seconds;

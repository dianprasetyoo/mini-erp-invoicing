'use server';

import { type AuthTokens, ErrorCode } from '@mini-erp/contracts';
import { ApiError, gatewayRequest } from '@mini-erp/web-core/api';
import { setAuthCookies } from '@mini-erp/web-core/auth-cookies';
import { safeNextPath } from '@mini-erp/web-core/zones';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { type LoginState, loginSchema } from './login-schema';

const messages: Partial<Record<string, string>> = {
  [ErrorCode.INVALID_CREDENTIALS]: 'Email or password is incorrect.',
  [ErrorCode.TOO_MANY_REQUESTS]: 'Too many attempts. Please wait a minute and try again.',
  [ErrorCode.SERVICE_UNAVAILABLE]: 'The server could not be reached. Please try again.',
};

export async function login(_previous: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get('email') ?? '');
  const parsed = loginSchema.safeParse({ email, password: form.get('password') ?? '' });
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    return { email, fieldErrors: { email: fields.email?.[0], password: fields.password?.[0] } };
  }

  try {
    const tokens = await gatewayRequest<AuthTokens>('/auth/login', {
      method: 'POST',
      body: parsed.data,
      cache: 'no-store',
    });
    setAuthCookies(await cookies(), tokens);
  } catch (error) {
    const code = error instanceof ApiError ? error.code : undefined;
    return { email, error: (code && messages[code]) ?? 'Sign in failed. Please try again.' };
  }

  // outside the try: redirect() works by throwing
  redirect(safeNextPath(String(form.get('next') ?? '')));
}

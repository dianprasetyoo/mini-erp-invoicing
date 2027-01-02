'use client';

import { Button, Field, Input } from '@mini-erp/ui';
import { useActionState } from 'react';
import { login } from './login-action';
import type { LoginState } from './login-schema';

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={action} noValidate className="space-y-5">
      <input type="hidden" name="next" value={next ?? ''} />

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <Field label="Email" htmlFor="email" error={state.fieldErrors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          autoFocus
          defaultValue={state.email}
          invalid={!!state.fieldErrors?.email}
          aria-describedby={state.fieldErrors?.email ? 'email-message' : undefined}
        />
      </Field>

      <Field label="Password" htmlFor="password" error={state.fieldErrors?.password}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          invalid={!!state.fieldErrors?.password}
          aria-describedby={state.fieldErrors?.password ? 'password-message' : undefined}
        />
      </Field>

      <Button type="submit" loading={pending} className="w-full">
        Sign in
      </Button>
    </form>
  );
}

'use client';

import { Button, Field, Input, PasswordInput } from '@mini-erp/ui';
import { useActionState, useRef } from 'react';
import type { DemoAccount } from './demo-accounts';
import { login } from './login-action';
import type { LoginState } from './login-schema';

interface LoginFormProps {
  next?: string;
  demoAccounts?: DemoAccount[];
}

export function LoginForm({ next, demoAccounts = [] }: LoginFormProps) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  function fill(account: DemoAccount) {
    if (emailRef.current) emailRef.current.value = account.email;
    if (passwordRef.current) passwordRef.current.value = account.password;
    passwordRef.current?.focus();
  }

  return (
    <>
      <form action={action} noValidate className="space-y-5">
        <input type="hidden" name="next" value={next ?? ''} />

        {state.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <Field label="Email" htmlFor="email" error={state.fieldErrors?.email}>
          <Input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            autoFocus
            defaultValue={state.email}
            invalid={!!state.fieldErrors?.email}
            className="h-11"
            aria-describedby={state.fieldErrors?.email ? 'email-message' : undefined}
          />
        </Field>

        <Field label="Password" htmlFor="password" error={state.fieldErrors?.password}>
          <PasswordInput
            ref={passwordRef}
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            invalid={!!state.fieldErrors?.password}
            className="h-11"
            aria-describedby={state.fieldErrors?.password ? 'password-message' : undefined}
          />
        </Field>

        <Button type="submit" loading={pending} className="h-11 w-full">
          Sign in
        </Button>
      </form>

      {demoAccounts.length > 0 && (
        <section aria-labelledby="demo-accounts" className="mt-8">
          <h2 id="demo-accounts" className="text-xs font-medium text-gray-500">
            Demo accounts · click one to fill the form
          </h2>
          <ul className="mt-2 divide-y divide-gray-200 rounded-lg border border-gray-200">
            {demoAccounts.map((account) => (
              <li key={account.email}>
                <button
                  type="button"
                  onClick={() => fill(account)}
                  className="flex w-full items-start justify-between gap-4 px-3 py-2.5 text-left text-sm transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none"
                >
                  <span className="min-w-0">
                    <span className="block font-medium text-gray-900">{account.role}</span>
                    <span className="block text-xs text-gray-500">{account.access}</span>
                  </span>
                  <span className="shrink-0 text-right font-mono text-xs leading-5 text-gray-600">
                    <span className="block">{account.email}</span>
                    <span className="block">{account.password}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

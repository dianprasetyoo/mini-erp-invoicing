import { getSession } from '@mini-erp/web-core/session';
import { safeNextPath } from '@mini-erp/web-core/zones';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/features/auth/LoginForm';

export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { next } = await searchParams;
  const nextPath = typeof next === 'string' ? next : undefined;

  if (await getSession()) redirect(safeNextPath(nextPath));

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="flex size-11 items-center justify-center rounded-xl bg-brand-600 text-lg font-bold text-white">
            M
          </span>
          <h1 className="mt-4 text-xl font-semibold text-gray-900">Sign in to Mini ERP</h1>
          <p className="mt-1 text-sm text-gray-500">Customers, invoices and your dashboard.</p>
        </div>
        <div className="rounded-card border border-gray-200 bg-white p-6 shadow-xs">
          <LoginForm next={nextPath} />
        </div>
      </div>
    </main>
  );
}

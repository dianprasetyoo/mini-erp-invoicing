import { showDemoAccounts } from '@mini-erp/web-core/config';
import { getSession } from '@mini-erp/web-core/session';
import { safeNextPath } from '@mini-erp/web-core/zones';
import type { Metadata } from 'next';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { demoAccounts } from '@/features/auth/demo-accounts';
import { LoginForm } from '@/features/auth/LoginForm';
import { Waves } from '@/features/auth/Waves';

export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { next } = await searchParams;
  const nextPath = typeof next === 'string' ? next : undefined;

  if (await getSession()) redirect(safeNextPath(nextPath));

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Image
            src="/brand/slm-logo.png"
            alt="SLM"
            width={820}
            height={305}
            priority
            className="mx-auto h-auto w-24"
          />
          <h1 className="mt-8 text-center text-xl font-semibold text-gray-900">
            Sign in to Mini ERP
          </h1>
          <div className="mt-8">
            <LoginForm next={nextPath} demoAccounts={showDemoAccounts() ? demoAccounts : []} />
          </div>
        </div>
      </main>

      <Waves className="h-20 w-full sm:h-28 lg:h-36" />
    </div>
  );
}

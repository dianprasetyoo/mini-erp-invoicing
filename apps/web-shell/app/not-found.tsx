import { zonePaths } from '@mini-erp/web-core/zones';
import type { Metadata } from 'next';
import Image from 'next/image';
import { Waves } from '@/features/auth/Waves';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm text-center">
          <Image
            src="/brand/slm-logo.png"
            alt="SLM"
            width={820}
            height={305}
            className="mx-auto h-auto w-20"
          />
          <p className="mt-10 text-sm font-medium text-accent-600 tabular-nums">404</p>
          <h1 className="mt-2 text-xl font-semibold text-gray-900">This page doesn&apos;t exist</h1>
          <p className="mt-2 text-sm text-gray-500">
            The link may be old, or the address has a typo.
          </p>
          <a
            href={zonePaths.dashboard}
            className="mt-8 inline-flex h-10 items-center rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700"
          >
            Back to dashboard
          </a>
        </div>
      </main>
      <Waves className="h-20 w-full sm:h-28 lg:h-36" />
    </div>
  );
}

'use client';

import { Button } from '@mini-erp/ui';
import Image from 'next/image';
import { useEffect } from 'react';
import { Waves } from '@/features/auth/Waves';

// catches what the (app) boundary can't: a failure in the app layout itself, e.g. the gateway
// being down while the session and menu load
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && 'digest' in error ? String(error.digest) : undefined;

  useEffect(() => {
    console.error(error);
  }, [error]);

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
          <h1 className="mt-10 text-xl font-semibold text-gray-900">
            Mini ERP can&apos;t be reached
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            The server didn&apos;t answer in time. Give it a moment and try again.
          </p>
          <Button onClick={retry} className="mt-8">
            Try again
          </Button>
          {digest && <p className="mt-6 font-mono text-xs text-gray-400">Reference {digest}</p>}
        </div>
      </main>
      <Waves className="h-20 w-full sm:h-28 lg:h-36" />
    </div>
  );
}

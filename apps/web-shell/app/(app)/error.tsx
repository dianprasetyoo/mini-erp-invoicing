'use client';

import { Button, Card } from '@mini-erp/ui';
import { useEffect } from 'react';

// server errors reach the browser without their message, only a digest that matches the server log
export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && 'digest' in error ? String(error.digest) : undefined;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Card className="mx-auto max-w-lg px-6 py-10 text-center">
      <h2 className="text-base font-semibold text-gray-900">This page couldn&apos;t be loaded</h2>
      <p className="mt-2 text-sm text-gray-500">
        One of the services didn&apos;t answer in time. It usually works again after a moment.
      </p>
      <Button onClick={retry} className="mt-6">
        Try again
      </Button>
      {digest && <p className="mt-6 font-mono text-xs text-gray-400">Reference {digest}</p>}
    </Card>
  );
}

import { AppLayout } from '@mini-erp/web-core/app-layout';
import { zonePaths } from '@mini-erp/web-core/zones';
import type { ReactNode } from 'react';

export default function SignedInLayout({ children }: { children: ReactNode }) {
  return <AppLayout current={zonePaths.dashboard}>{children}</AppLayout>;
}

import type { ReactNode } from 'react';

export interface NavItem {
  // a full path, e.g. /invoices; zones are separate apps, so these are plain links
  href: string;
  label: string;
  icon?: ReactNode;
  // hidden when 0 or missing
  badge?: number;
  badgeTone?: 'red' | 'gray';
  // read out instead of the bare number, e.g. "3 overdue invoices"
  badgeLabel?: string;
}

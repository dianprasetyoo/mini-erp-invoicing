import 'server-only';
import { type InvoiceCounts, Permission } from '@mini-erp/contracts';
import { updateTag } from 'next/cache';
import { cache } from 'react';
import { api } from './api/server-api.js';
import type { NavBadges } from './nav-badges-types.js';
import { can } from './permissions.js';
import { getSession } from './session.js';

export type { NavBadges } from './nav-badges-types.js';

export const INVOICE_COUNTS_TAG = 'invoice-counts';

// the badge is on every page of every zone, so it's cached briefly; the cache key includes the
// authorization header, so users never share an entry
const NAV_BADGES_REVALIDATE_SEC = 60;

export const getNavBadges = cache(async (): Promise<NavBadges> => {
  if (!can(await getSession(), Permission.INVOICE_READ)) return {};
  try {
    const counts = await api.get<InvoiceCounts>('/invoices/counts', {
      next: { tags: [INVOICE_COUNTS_TAG], revalidate: NAV_BADGES_REVALIDATE_SEC },
    });
    return { overdueInvoices: counts.overdue };
  } catch {
    // a badge is a nice-to-have, it must never take the page down with it
    return {};
  }
});

// call from server actions that create invoices or change their status, so the badge and the
// status tabs show the new numbers straight away
export function refreshInvoiceCounts(): void {
  updateTag(INVOICE_COUNTS_TAG);
}

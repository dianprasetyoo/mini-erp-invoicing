import { describe, expect, it } from 'vitest';
import { buildNav, roleLabel } from './app-nav.js';
import type { Session } from './permissions.js';

const session = (permissions: string[]): Session => ({
  userId: 'u1',
  sessionId: 's1',
  role: 'STAFF',
  permissions: permissions as Session['permissions'],
  expiresAt: new Date(),
});

const everything = ['dashboard.read', 'customer.read', 'invoice.read'];

describe('buildNav', () => {
  it('lists the three zones in order', () => {
    expect(buildNav(session(everything), {}).map((item) => item.href)).toEqual([
      '/',
      '/customers',
      '/invoices',
    ]);
  });

  it('leaves out what the user cannot open', () => {
    expect(buildNav(session(['invoice.read']), {}).map((item) => item.label)).toEqual(['Invoices']);
  });

  it('puts the overdue count on Invoices only', () => {
    const nav = buildNav(session(everything), { overdueInvoices: 3 });

    expect(nav.find((item) => item.href === '/invoices')).toMatchObject({
      badge: 3,
      badgeLabel: '3 overdue invoices',
    });
    expect(nav.filter((item) => item.badge)).toHaveLength(1);
  });

  it('says invoice for one', () => {
    const nav = buildNav(session(everything), { overdueInvoices: 1 });

    expect(nav.at(-1)?.badgeLabel).toBe('1 overdue invoice');
  });

  it('shows no badge at zero', () => {
    expect(buildNav(session(everything), { overdueInvoices: 0 }).at(-1)?.badge).toBeUndefined();
  });
});

describe('roleLabel', () => {
  it('turns role codes into words', () => {
    expect(roleLabel('ADMIN')).toBe('Admin');
  });
});

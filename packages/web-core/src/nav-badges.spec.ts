import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeAccessToken, inSeconds } from '../test/tokens.js';

const cookieStore = new Map<string, { value: string }>();
const updateTag = vi.fn();
vi.mock('next/headers', () => ({ cookies: () => Promise.resolve(cookieStore) }));
vi.mock('next/cache', () => ({ updateTag }));

const { getNavBadges, INVOICE_COUNTS_TAG, refreshInvoiceCounts } = await import('./nav-badges.js');

const signInWith = (permissions: string[]) =>
  cookieStore.set('mini_erp_access', {
    value: fakeAccessToken({ exp: inSeconds(600), permissions }),
  });

describe('getNavBadges', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    cookieStore.clear();
    vi.stubEnv('GATEWAY_URL', 'http://gateway.test/api/v1');
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns the overdue count, cached briefly under the invoice counts tag', async () => {
    signInWith(['invoice.read']);
    fetchMock.mockResolvedValue(
      Response.json({ all: 25, DRAFT: 5, SENT: 7, PAID: 10, CANCELLED: 3, overdue: 3 }),
    );

    expect(await getNavBadges()).toEqual({ overdueInvoices: 3 });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit & { next: unknown }];
    expect(url).toBe('http://gateway.test/api/v1/invoices/counts');
    expect(init.next).toEqual({ tags: [INVOICE_COUNTS_TAG], revalidate: 60 });
  });

  it('does not ask when the user cannot read invoices', async () => {
    signInWith(['customer.read']);

    expect(await getNavBadges()).toEqual({});
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows no badge instead of failing when the gateway is down', async () => {
    signInWith(['invoice.read']);
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    expect(await getNavBadges()).toEqual({});
  });
});

describe('refreshInvoiceCounts', () => {
  it('expires the invoice counts tag', () => {
    refreshInvoiceCounts();

    expect(updateTag).toHaveBeenCalledWith(INVOICE_COUNTS_TAG);
  });
});

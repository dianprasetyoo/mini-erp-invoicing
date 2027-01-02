import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import type { StatsRepository } from './stats.repository.js';
import { StatsService } from './stats.service.js';

const d = (value: string) => new Prisma.Decimal(value);

describe('StatsService', () => {
  let repo: Record<keyof StatsRepository, ReturnType<typeof vi.fn>>;
  let service: StatsService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-03-15T22:00:00.000Z'));
    repo = {
      totalsByStatus: vi.fn().mockResolvedValue([
        { status: 'PAID', count: 2, amount: d('3000000') },
        { status: 'SENT', count: 3, amount: d('4500000.50') },
        { status: 'DRAFT', count: 1, amount: d('0') },
      ]),
      overdueByDueDate: vi
        .fn()
        .mockResolvedValue([
          { dueDate: new Date('2027-03-01T00:00:00.000Z'), count: 1, amount: d('1500000') },
        ]),
      paidRevenueByMonth: vi.fn().mockResolvedValue([
        { month: '2027-01', revenue: d('1000000') },
        { month: '2027-03', revenue: d('2000000') },
      ]),
      recent: vi.fn().mockResolvedValue([]),
      topPaidCustomers: vi.fn().mockResolvedValue([
        {
          customerId: '0190a0b0-0000-7000-8000-000000000001',
          customerName: 'PT Samudra',
          paidInvoiceCount: 2,
          revenue: d('3000000'),
        },
      ]),
    };
    service = new StatsService(repo as unknown as StatsRepository);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('adds up the totals per status', async () => {
    const stats = await service.summary();

    expect(stats.invoiceCount).toBe(6);
    expect(stats.revenue).toBe('3000000.00');
    expect(stats.outstanding).toBe('4500000.50');
  });

  it('lists every status, with zero for the ones without invoices', async () => {
    const stats = await service.summary();

    expect(stats.countByStatus).toEqual({ DRAFT: 1, SENT: 3, PAID: 2, CANCELLED: 0 });
  });

  it('counts overdue from the start of today (UTC)', async () => {
    const stats = await service.summary();

    expect(repo.overdueByDueDate).toHaveBeenCalledWith(new Date('2027-03-15T00:00:00.000Z'));
    expect(stats.overdue).toMatchObject({ count: 1, amount: '1500000.00' });
    expect(stats.overdue.aging[0]).toEqual({ bucket: '1-30', count: 1, amount: '1500000.00' });
  });

  it('shows six months of revenue with empty months as zero', async () => {
    const stats = await service.summary();

    expect(repo.paidRevenueByMonth).toHaveBeenCalledWith(new Date('2026-10-01T00:00:00.000Z'));
    expect(stats.revenueTrend).toEqual([
      { month: '2026-10', revenue: '0.00' },
      { month: '2026-11', revenue: '0.00' },
      { month: '2026-12', revenue: '0.00' },
      { month: '2027-01', revenue: '1000000.00' },
      { month: '2027-02', revenue: '0.00' },
      { month: '2027-03', revenue: '2000000.00' },
    ]);
  });

  it('asks for the five newest invoices', async () => {
    await service.summary();

    expect(repo.recent).toHaveBeenCalledWith(5);
  });

  it('returns the top five paying customers with money as strings', async () => {
    const stats = await service.summary();

    expect(repo.topPaidCustomers).toHaveBeenCalledWith(5);
    expect(stats.topCustomers).toEqual([
      {
        customerId: '0190a0b0-0000-7000-8000-000000000001',
        customerName: 'PT Samudra',
        paidInvoiceCount: 2,
        revenue: '3000000.00',
      },
    ]);
  });

  it('works on an empty database', async () => {
    repo.totalsByStatus.mockResolvedValue([]);
    repo.overdueByDueDate.mockResolvedValue([]);
    repo.topPaidCustomers.mockResolvedValue([]);
    repo.paidRevenueByMonth.mockResolvedValue([]);

    const stats = await service.summary();

    expect(stats).toMatchObject({
      invoiceCount: 0,
      revenue: '0.00',
      outstanding: '0.00',
      overdue: { count: 0, amount: '0.00' },
      recentInvoices: [],
      topCustomers: [],
    });
    expect(stats.revenueTrend.every((month) => month.revenue === '0.00')).toBe(true);
  });
});

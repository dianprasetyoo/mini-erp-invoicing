import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import type { CustomersClient } from './customers.client.js';
import { CreateInvoiceDto } from './dto/create-invoice.dto.js';
import { ListInvoicesQueryDto } from './dto/list-invoices.query.js';
import { UpdateInvoiceDto } from './dto/update-invoice.dto.js';
import type { InvoiceWithItems } from './invoice.mapper.js';
import type { InvoicesRepository } from './invoices.repository.js';
import { InvoicesService } from './invoices.service.js';

const caller = { userId: 'u1', permissions: ['invoice.write', 'customer.read'] };

function createDto(values: Record<string, unknown> = {}): CreateInvoiceDto {
  return plainToInstance(CreateInvoiceDto, {
    customerId: 'c1',
    issueDate: '2027-01-02',
    dueDate: '2027-02-01',
    items: [
      { description: 'Sea freight', quantity: 2, unitPrice: '1500000.00' },
      { description: 'Handling', quantity: 1, unitPrice: '250000.50' },
    ],
    ...values,
  });
}

function savedRow(data: Prisma.InvoiceCreateInput): InvoiceWithItems {
  const items = (data.items?.create ?? []) as {
    description: string;
    quantity: number;
    unitPrice: string;
    amount: Prisma.Decimal;
  }[];
  return {
    id: 'i1',
    invoiceNo: 26,
    customerId: data.customerId,
    customerName: data.customerName,
    status: 'DRAFT',
    issueDate: data.issueDate as Date,
    dueDate: data.dueDate as Date,
    totalAmount: new Prisma.Decimal(data.totalAmount as Prisma.Decimal),
    notes: data.notes ?? null,
    createdById: data.createdById,
    createdAt: new Date(),
    updatedAt: new Date(),
    items: items.map((item, i) => ({
      id: `it${i}`,
      invoiceId: 'i1',
      description: item.description,
      quantity: item.quantity,
      unitPrice: new Prisma.Decimal(item.unitPrice),
      amount: item.amount,
    })),
  };
}

function stored(overrides: Partial<InvoiceWithItems> = {}): InvoiceWithItems {
  return {
    id: 'i1',
    invoiceNo: 3,
    customerId: 'c1',
    customerName: 'PT Samudra Logistik',
    status: 'DRAFT',
    issueDate: new Date('2027-01-02'),
    dueDate: new Date('2027-02-01'),
    totalAmount: new Prisma.Decimal('3000000'),
    notes: null,
    createdById: 'u1',
    createdAt: new Date('2027-01-02T03:00:00.000Z'),
    updatedAt: new Date('2027-01-02T03:00:00.000Z'),
    items: [
      {
        id: 'it1',
        invoiceId: 'i1',
        description: 'Sea freight',
        quantity: 2,
        unitPrice: new Prisma.Decimal('1500000'),
        amount: new Prisma.Decimal('3000000'),
      },
    ],
    ...overrides,
  };
}

describe('InvoicesService', () => {
  let repo: {
    create: ReturnType<typeof vi.fn>;
    findMany: ReturnType<typeof vi.fn>;
    countByStatus: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    updateDraft: ReturnType<typeof vi.fn>;
    withLock: ReturnType<typeof vi.fn>;
    findHistory: ReturnType<typeof vi.fn>;
  };
  let lock: {
    lock: ReturnType<typeof vi.fn>;
    reload: ReturnType<typeof vi.fn>;
    addItem: ReturnType<typeof vi.fn>;
    updateItem: ReturnType<typeof vi.fn>;
    deleteItem: ReturnType<typeof vi.fn>;
    setTotal: ReturnType<typeof vi.fn>;
    changeStatus: ReturnType<typeof vi.fn>;
  };
  let customers: { getActiveCustomer: ReturnType<typeof vi.fn> };
  let service: InvoicesService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-10T09:00:00.000Z'));
    repo = {
      create: vi.fn((data: Prisma.InvoiceCreateInput) => Promise.resolve(savedRow(data))),
      findMany: vi.fn().mockResolvedValue({ rows: [], total: 0 }),
      countByStatus: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      findById: vi.fn(),
      updateDraft: vi.fn().mockResolvedValue(true),
      withLock: vi.fn((work: (l: typeof lock) => Promise<unknown>) => work(lock)),
      findHistory: vi.fn(),
    };
    lock = {
      lock: vi.fn().mockResolvedValue(stored()),
      reload: vi.fn().mockResolvedValue(stored()),
      addItem: vi.fn(),
      updateItem: vi.fn(),
      deleteItem: vi.fn(),
      setTotal: vi.fn(),
      changeStatus: vi.fn(),
    };
    customers = {
      getActiveCustomer: vi.fn().mockResolvedValue({ id: 'c1', name: 'PT Samudra Logistik' }),
    };
    service = new InvoicesService(
      repo as unknown as InvoicesRepository,
      customers as unknown as CustomersClient,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('create', () => {
    it('calculates every amount and the total itself', async () => {
      const invoice = await service.create(createDto(), caller);

      expect(invoice.items.map((item) => item.amount)).toEqual(['3000000.00', '250000.50']);
      expect(invoice.totalAmount).toBe('3250000.50');
      expect(invoice.invoiceNumber).toBe('INV-000026');
      expect(invoice.status).toBe('DRAFT');
    });

    it('copies the customer name from service-customers, passing the caller on', async () => {
      await service.create(createDto(), caller);

      expect(customers.getActiveCustomer).toHaveBeenCalledWith('c1', caller);
      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({ customerId: 'c1', customerName: 'PT Samudra Logistik' }),
      );
    });

    it('writes the first history row and remembers who created it', async () => {
      await service.create(createDto(), caller);

      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          createdById: 'u1',
          history: { create: { fromStatus: null, toStatus: 'DRAFT', changedById: 'u1' } },
        }),
      );
    });

    it('saves a draft without items with a zero total', async () => {
      const invoice = await service.create(createDto({ items: [] }), caller);

      expect(invoice.totalAmount).toBe('0.00');
      expect(invoice.allowedTransitions).toEqual(['CANCELLED']);
    });

    it('rejects a due date before the issue date, without calling other services', async () => {
      const error = await service
        .create(createDto({ dueDate: '2027-01-01' }), caller)
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        details: { dueDate: ['dueDate must be on or after issueDate'] },
      });
      expect(customers.getActiveCustomer).not.toHaveBeenCalled();
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('accepts a due date on the issue date', async () => {
      await expect(
        service.create(createDto({ dueDate: '2027-01-02' }), caller),
      ).resolves.toBeDefined();
    });

    it('rejects a total that does not fit the money column', async () => {
      const dto = createDto({
        items: [{ description: 'Huge', quantity: 1_000_000, unitPrice: '9999999999999.99' }],
      });

      await expect(service.create(dto, caller)).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('does not save anything when the customer check fails', async () => {
      customers.getActiveCustomer.mockRejectedValue(new BadRequestException());

      await expect(service.create(createDto(), caller)).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.create).not.toHaveBeenCalled();
    });
  });

  describe('list', () => {
    const list = (values: Record<string, unknown> = {}) =>
      service.list(plainToInstance(ListInvoicesQueryDto, values));
    const whereOf = () => (repo.findMany.mock.calls[0]?.[0] as { where: unknown }).where;

    it('sorts by issue date, newest first, by default', async () => {
      await list();

      expect(repo.findMany).toHaveBeenCalledWith({
        where: {},
        orderBy: { issueDate: 'desc' },
        skip: 0,
        take: 20,
      });
    });

    it('filters by status, customer and issue date range', async () => {
      await list({
        status: 'SENT',
        customerId: 'c1',
        issueDateFrom: '2027-01-01',
        issueDateTo: '2027-01-31',
      });

      expect(whereOf()).toEqual({
        status: 'SENT',
        customerId: 'c1',
        issueDate: { gte: new Date('2027-01-01'), lte: new Date('2027-01-31') },
      });
    });

    it('accepts an open-ended date range', async () => {
      await list({ issueDateFrom: '2027-01-01' });

      expect(whereOf()).toEqual({ issueDate: { gte: new Date('2027-01-01') } });
    });

    it('searches the customer name', async () => {
      await list({ search: 'samudra' });

      expect(whereOf()).toEqual({
        OR: [{ customerName: { contains: 'samudra', mode: 'insensitive' } }],
      });
    });

    it('also matches the invoice number when the search looks like one', async () => {
      await list({ search: 'INV-000012' });

      expect(whereOf()).toEqual({
        OR: [{ customerName: { contains: 'INV-000012', mode: 'insensitive' } }, { invoiceNo: 12 }],
      });
    });

    it('keeps only SENT invoices due before today when overdue=true', async () => {
      await list({ overdue: 'true', customerId: 'c1' });

      expect(whereOf()).toEqual({
        customerId: 'c1',
        AND: [{ status: 'SENT', dueDate: { lt: new Date('2027-01-10T00:00:00.000Z') } }],
      });
    });

    it('rejects an overdue value that is not true or false', async () => {
      const query = plainToInstance(ListInvoicesQueryDto, { overdue: 'maybe' });

      expect(await validate(query)).toHaveLength(1);
    });

    it('ignores overdue=false', async () => {
      await list({ overdue: 'false' });

      expect(whereOf()).toEqual({});
    });

    it('returns pagination meta', async () => {
      repo.findMany.mockResolvedValue({ rows: [], total: 45 });

      const result = await list({ page: '2', limit: '20' });

      expect(result.meta).toEqual({ page: 2, limit: 20, total: 45, totalPages: 3 });
    });
  });

  describe('counts', () => {
    it('counts each status, the total and overdue', async () => {
      repo.countByStatus.mockResolvedValue([
        { status: 'SENT', count: 7 },
        { status: 'PAID', count: 10 },
      ]);
      repo.count.mockResolvedValue(3);

      const counts = await service.counts({});

      expect(counts).toEqual({ all: 17, DRAFT: 0, SENT: 7, PAID: 10, CANCELLED: 0, overdue: 3 });
    });

    it('applies the same filters to every number', async () => {
      await service.counts({ search: 'laut', issueDateFrom: '2027-01-01' });

      const filters = {
        issueDate: { gte: new Date('2027-01-01') },
        OR: [{ customerName: { contains: 'laut', mode: 'insensitive' } }],
      };
      expect(repo.countByStatus).toHaveBeenCalledWith(filters);
      expect(repo.count).toHaveBeenCalledWith({
        ...filters,
        AND: [{ status: 'SENT', dueDate: { lt: new Date('2027-01-10T00:00:00.000Z') } }],
      });
    });
  });

  describe('getById', () => {
    it('throws NOT_FOUND for an unknown id', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(service.getById('missing')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('returns the detail with items', async () => {
      repo.findById.mockResolvedValue(stored());

      const invoice = await service.getById('i1');

      expect(invoice.items).toHaveLength(1);
      expect(invoice.allowedTransitions).toEqual(['SENT', 'CANCELLED']);
    });
  });

  describe('update', () => {
    const update = (values: Record<string, unknown>) =>
      service.update('i1', plainToInstance(UpdateInvoiceDto, values), caller);

    beforeEach(() => {
      repo.findById.mockResolvedValue(stored());
    });

    it('changes only the fields that were sent', async () => {
      await update({ dueDate: '2027-03-01', notes: null });

      expect(repo.updateDraft).toHaveBeenCalledWith('i1', {
        dueDate: new Date('2027-03-01'),
        notes: null,
      });
      expect(customers.getActiveCustomer).not.toHaveBeenCalled();
    });

    it('checks a new customer and copies its name', async () => {
      customers.getActiveCustomer.mockResolvedValue({ id: 'c2', name: 'PT Nusantara Bahari' });

      await update({ customerId: 'c2' });

      expect(customers.getActiveCustomer).toHaveBeenCalledWith('c2', caller);
      expect(repo.updateDraft).toHaveBeenCalledWith('i1', {
        customerId: 'c2',
        customerName: 'PT Nusantara Bahari',
      });
    });

    it('does not call service-customers when the customer stays the same', async () => {
      await update({ customerId: 'c1' });

      expect(customers.getActiveCustomer).not.toHaveBeenCalled();
      expect(repo.updateDraft).not.toHaveBeenCalled();
    });

    it('compares a new due date with the saved issue date', async () => {
      const error = await update({ dueDate: '2026-12-31' }).catch((e: unknown) => e);

      expect((error as BadRequestException).getResponse()).toMatchObject({
        details: { dueDate: ['dueDate must be on or after issueDate'] },
      });
      expect(repo.updateDraft).not.toHaveBeenCalled();
    });

    it('compares a new issue date with the saved due date', async () => {
      await expect(update({ issueDate: '2027-03-01' })).rejects.toBeInstanceOf(BadRequestException);
    });

    it.each(['SENT', 'PAID', 'CANCELLED'] as const)(
      'refuses to edit a %s invoice',
      async (status) => {
        repo.findById.mockResolvedValue(stored({ status }));

        await expect(update({ notes: 'late change' })).rejects.toBeInstanceOf(ConflictException);
        expect(repo.updateDraft).not.toHaveBeenCalled();
      },
    );

    it('refuses when the invoice was sent between the read and the write', async () => {
      repo.findById
        .mockResolvedValueOnce(stored())
        .mockResolvedValueOnce(stored({ status: 'SENT' }));
      repo.updateDraft.mockResolvedValue(false);

      await expect(update({ notes: 'too late' })).rejects.toBeInstanceOf(ConflictException);
    });

    it('throws NOT_FOUND for an unknown id', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(update({ notes: 'x' })).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('items', () => {
    const twoItems = () =>
      stored({
        totalAmount: new Prisma.Decimal('3250000.50'),
        items: [
          {
            id: 'it1',
            invoiceId: 'i1',
            description: 'Sea freight',
            quantity: 2,
            unitPrice: new Prisma.Decimal('1500000'),
            amount: new Prisma.Decimal('3000000'),
          },
          {
            id: 'it2',
            invoiceId: 'i1',
            description: 'Handling',
            quantity: 1,
            unitPrice: new Prisma.Decimal('250000.50'),
            amount: new Prisma.Decimal('250000.50'),
          },
        ],
      });
    const savedTotal = () => (lock.setTotal.mock.calls[0]?.[1] as Prisma.Decimal).toFixed(2);

    beforeEach(() => {
      lock.lock.mockResolvedValue(twoItems());
    });

    it('adds an item with its amount and a new total', async () => {
      await service.addItem('i1', { description: 'Storage', quantity: 3, unitPrice: '100000.00' });

      expect(lock.addItem).toHaveBeenCalledWith('i1', {
        description: 'Storage',
        quantity: 3,
        unitPrice: '100000.00',
        amount: new Prisma.Decimal('300000'),
      });
      expect(savedTotal()).toBe('3550000.50');
    });

    it('changes only the sent fields of an item and recalculates', async () => {
      await service.updateItem('i1', 'it1', { quantity: 4 });

      expect(lock.updateItem).toHaveBeenCalledWith('it1', {
        description: 'Sea freight',
        quantity: 4,
        unitPrice: new Prisma.Decimal('1500000'),
        amount: new Prisma.Decimal('6000000'),
      });
      expect(savedTotal()).toBe('6250000.50');
    });

    it('removes an item and recalculates', async () => {
      await service.deleteItem('i1', 'it2');

      expect(lock.deleteItem).toHaveBeenCalledWith('it2');
      expect(savedTotal()).toBe('3000000.00');
    });

    it('brings the total back to zero when the last item goes', async () => {
      lock.lock.mockResolvedValue(stored());

      await service.deleteItem('i1', 'it1');

      expect(savedTotal()).toBe('0.00');
    });

    it('does not touch an item that belongs to another invoice', async () => {
      await expect(service.deleteItem('i1', 'other-invoice-item')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(service.updateItem('i1', 'other-invoice-item', {})).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(lock.deleteItem).not.toHaveBeenCalled();
      expect(lock.updateItem).not.toHaveBeenCalled();
    });

    it.each(['SENT', 'PAID', 'CANCELLED'] as const)(
      'refuses to change items of a %s invoice',
      async (status) => {
        lock.lock.mockResolvedValue(stored({ status }));

        await expect(
          service.addItem('i1', { description: 'Late', quantity: 1, unitPrice: '1.00' }),
        ).rejects.toBeInstanceOf(ConflictException);
        expect(lock.addItem).not.toHaveBeenCalled();
        expect(lock.setTotal).not.toHaveBeenCalled();
      },
    );

    it('throws NOT_FOUND for an unknown invoice', async () => {
      lock.lock.mockResolvedValue(null);

      await expect(service.deleteItem('missing', 'it1')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('refuses an item that makes the total too large', async () => {
      await expect(
        service.addItem('i1', {
          description: 'Huge',
          quantity: 1_000_000,
          unitPrice: '9999999999999.99',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(lock.setTotal).not.toHaveBeenCalled();
    });
  });

  describe('status actions', () => {
    const codeOf = (error: unknown) =>
      ((error as ConflictException).getResponse() as { code: string }).code;

    it('sends a draft and writes who did it, with the note', async () => {
      await service.send('i1', { note: 'Emailed to finance' }, 'u2');

      expect(lock.changeStatus).toHaveBeenCalledWith('i1', {
        from: 'DRAFT',
        to: 'SENT',
        changedById: 'u2',
        note: 'Emailed to finance',
      });
    });

    it('stores a missing note as null', async () => {
      await service.send('i1', {}, 'u2');

      expect(lock.changeStatus).toHaveBeenCalledWith('i1', expect.objectContaining({ note: null }));
    });

    it('refuses to send a draft without items', async () => {
      lock.lock.mockResolvedValue(stored({ items: [] }));

      const error = await service.send('i1', {}, 'u2').catch((e: unknown) => e);

      expect(codeOf(error)).toBe('INVOICE_HAS_NO_ITEMS');
      expect(lock.changeStatus).not.toHaveBeenCalled();
    });

    it('marks a sent invoice as paid', async () => {
      lock.lock.mockResolvedValue(stored({ status: 'SENT' }));

      await service.markPaid('i1', {}, 'u1');

      expect(lock.changeStatus).toHaveBeenCalledWith(
        'i1',
        expect.objectContaining({ from: 'SENT', to: 'PAID' }),
      );
    });

    it('refuses to mark a draft as paid', async () => {
      const error = await service.markPaid('i1', {}, 'u1').catch((e: unknown) => e);

      expect(codeOf(error)).toBe('INVALID_STATUS_TRANSITION');
      expect(lock.changeStatus).not.toHaveBeenCalled();
    });

    it.each(['DRAFT', 'SENT'] as const)('cancels a %s invoice', async (status) => {
      lock.lock.mockResolvedValue(stored({ status }));

      await service.cancel('i1', { note: 'Shipment cancelled' }, 'u1');

      expect(lock.changeStatus).toHaveBeenCalledWith(
        'i1',
        expect.objectContaining({ from: status, to: 'CANCELLED' }),
      );
    });

    it.each(['PAID', 'CANCELLED'] as const)('cannot cancel a %s invoice', async (status) => {
      lock.lock.mockResolvedValue(stored({ status }));

      const error = await service.cancel('i1', {}, 'u1').catch((e: unknown) => e);

      expect(codeOf(error)).toBe('INVALID_STATUS_TRANSITION');
    });

    it('throws NOT_FOUND for an unknown invoice', async () => {
      lock.lock.mockResolvedValue(null);

      await expect(service.send('missing', {}, 'u1')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('history', () => {
    it('returns the changes in order', async () => {
      repo.findHistory.mockResolvedValue([
        {
          id: 'h1',
          invoiceId: 'i1',
          fromStatus: null,
          toStatus: 'DRAFT',
          note: null,
          changedById: 'u1',
          changedAt: new Date('2027-01-02T03:00:00.000Z'),
        },
        {
          id: 'h2',
          invoiceId: 'i1',
          fromStatus: 'DRAFT',
          toStatus: 'SENT',
          note: 'Emailed',
          changedById: 'u2',
          changedAt: new Date('2027-01-03T03:00:00.000Z'),
        },
      ]);

      const history = await service.history('i1');

      expect(history).toEqual([
        {
          id: 'h1',
          fromStatus: null,
          toStatus: 'DRAFT',
          note: null,
          changedById: 'u1',
          changedAt: '2027-01-02T03:00:00.000Z',
        },
        {
          id: 'h2',
          fromStatus: 'DRAFT',
          toStatus: 'SENT',
          note: 'Emailed',
          changedById: 'u2',
          changedAt: '2027-01-03T03:00:00.000Z',
        },
      ]);
    });

    it('throws NOT_FOUND for an unknown invoice', async () => {
      repo.findHistory.mockResolvedValue(null);

      await expect(service.history('missing')).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});

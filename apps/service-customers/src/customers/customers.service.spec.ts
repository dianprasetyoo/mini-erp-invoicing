import { ConflictException, NotFoundException } from '@nestjs/common';
import { ErrorCode } from '@mini-erp/contracts';
import { plainToInstance } from 'class-transformer';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Customer as CustomerRow } from '../generated/prisma/client.js';
import type { CustomersRepository } from './customers.repository.js';
import { CustomersService } from './customers.service.js';
import { ListCustomersQueryDto } from './dto/list-customers.query.js';

function row(overrides: Partial<CustomerRow> = {}): CustomerRow {
  const date = new Date('2027-01-01T00:00:00.000Z');
  return {
    id: 'c1',
    customerNo: 1,
    name: 'PT Test',
    email: null,
    phone: null,
    address: null,
    archivedAt: null,
    createdAt: date,
    updatedAt: date,
    ...overrides,
  };
}

function query(values: Record<string, unknown> = {}): ListCustomersQueryDto {
  return plainToInstance(ListCustomersQueryDto, values);
}

describe('CustomersService', () => {
  let repo: {
    findMany: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    countByState: ReturnType<typeof vi.fn>;
  };
  let service: CustomersService;

  beforeEach(() => {
    repo = {
      findMany: vi.fn().mockResolvedValue({ rows: [row()], total: 41 }),
      findById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      countByState: vi.fn(),
    };
    service = new CustomersService(repo as unknown as CustomersRepository);
  });

  describe('list', () => {
    it('hides archived customers and pages by default', async () => {
      const result = await service.list(query());

      expect(repo.findMany).toHaveBeenCalledWith({
        where: { archivedAt: null },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 20,
      });
      expect(result.meta).toEqual({ page: 1, limit: 20, total: 41, totalPages: 3 });
      expect(result.data[0]?.customerCode).toBe('CUST-00001');
    });

    it('includes archived customers when asked', async () => {
      await service.list(query({ includeArchived: 'true', page: '3', limit: '10' }));

      expect(repo.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {}, skip: 20, take: 10 }),
      );
    });

    it('reads includeArchived=false as false', () => {
      expect(query({ includeArchived: 'false' }).includeArchived).toBe(false);
    });

    it('searches name, email and phone', async () => {
      await service.list(query({ search: 'samudra', sort: 'name', order: 'asc' }));

      expect(repo.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            archivedAt: null,
            OR: [
              { name: { contains: 'samudra', mode: 'insensitive' } },
              { email: { contains: 'samudra', mode: 'insensitive' } },
              { phone: { contains: 'samudra' } },
            ],
          },
          orderBy: { name: 'asc' },
        }),
      );
    });

    it('also matches the customer number when the search looks like a code', async () => {
      await service.list(query({ search: 'CUST-00012' }));

      const { where } = repo.findMany.mock.calls[0]?.[0] as { where: { OR: unknown[] } };
      expect(where.OR).toContainEqual({ customerNo: 12 });
    });
  });

  describe('getById', () => {
    it('returns archived customers too', async () => {
      repo.findById.mockResolvedValue(row({ archivedAt: new Date('2027-01-01T00:00:00.000Z') }));

      const customer = await service.getById('c1');

      expect(customer.archivedAt).toBe('2027-01-01T00:00:00.000Z');
    });

    it('throws NOT_FOUND for an unknown id', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(service.getById('missing')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('create', () => {
    it('stores missing optional fields as null', async () => {
      repo.create.mockResolvedValue(row({ name: 'PT Baru' }));

      await service.create({ name: 'PT Baru' });

      expect(repo.create).toHaveBeenCalledWith({
        name: 'PT Baru',
        email: null,
        phone: null,
        address: null,
      });
    });
  });

  describe('update', () => {
    it('updates an active customer', async () => {
      repo.findById.mockResolvedValue(row());
      repo.update.mockResolvedValue(row({ phone: '021-555' }));

      const customer = await service.update('c1', { phone: '021-555' });

      expect(repo.update).toHaveBeenCalledWith('c1', { phone: '021-555' });
      expect(customer.phone).toBe('021-555');
    });

    it('refuses to edit an archived customer', async () => {
      repo.findById.mockResolvedValue(row({ archivedAt: new Date() }));

      const error = await service.update('c1', { name: 'New' }).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ConflictException);
      expect((error as ConflictException).getResponse()).toMatchObject({
        code: ErrorCode.CUSTOMER_ARCHIVED,
      });
      expect(repo.update).not.toHaveBeenCalled();
    });

    it('throws NOT_FOUND for an unknown id', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(service.update('missing', {})).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('archive', () => {
    it('sets archivedAt on an active customer', async () => {
      repo.findById.mockResolvedValue(row());
      repo.update.mockResolvedValue(row({ archivedAt: new Date() }));

      const customer = await service.archive('c1');

      expect(repo.update).toHaveBeenCalledWith('c1', { archivedAt: expect.any(Date) });
      expect(customer.archivedAt).not.toBeNull();
    });

    it('does nothing when the customer is already archived', async () => {
      repo.findById.mockResolvedValue(row({ archivedAt: new Date() }));

      await service.archive('c1');

      expect(repo.update).not.toHaveBeenCalled();
    });
  });

  it('counts active and archived customers', async () => {
    repo.countByState.mockResolvedValue({ active: 9, archived: 1 });

    await expect(service.count()).resolves.toEqual({ active: 9, archived: 1 });
  });
});

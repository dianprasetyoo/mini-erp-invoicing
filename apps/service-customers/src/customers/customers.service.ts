import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { type Customer, ErrorCode, type Paginated } from '@mini-erp/contracts';
import { paginate, toSkipTake } from '../common/pagination/pagination.js';
import type { Customer as CustomerRow, Prisma } from '../generated/prisma/client.js';
import { parseCustomerCode, toCustomer } from './customer.mapper.js';
import { CustomersRepository } from './customers.repository.js';
import type { CreateCustomerDto } from './dto/create-customer.dto.js';
import type { ListCustomersQueryDto } from './dto/list-customers.query.js';
import type { UpdateCustomerDto } from './dto/update-customer.dto.js';

export interface CustomerCount {
  active: number;
  archived: number;
}

@Injectable()
export class CustomersService {
  constructor(private readonly customers: CustomersRepository) {}

  async list(query: ListCustomersQueryDto): Promise<Paginated<Customer>> {
    const { rows, total } = await this.customers.findMany({
      where: buildWhere(query),
      orderBy: { [query.sort]: query.order },
      ...toSkipTake(query),
    });
    return paginate(rows.map(toCustomer), total, query);
  }

  // archived customers are still returned: old invoices and the detail page need them
  async getById(id: string): Promise<Customer> {
    return toCustomer(await this.findOrThrow(id));
  }

  async create(dto: CreateCustomerDto): Promise<Customer> {
    const row = await this.customers.create({
      name: dto.name,
      email: dto.email ?? null,
      phone: dto.phone ?? null,
      address: dto.address ?? null,
    });
    return toCustomer(row);
  }

  async update(id: string, dto: UpdateCustomerDto): Promise<Customer> {
    const current = await this.findOrThrow(id);
    if (current.archivedAt) {
      throw new ConflictException({
        code: ErrorCode.CUSTOMER_ARCHIVED,
        message: 'Archived customers cannot be edited',
      });
    }
    return toCustomer(await this.customers.update(id, dto));
  }

  async archive(id: string): Promise<Customer> {
    const current = await this.findOrThrow(id);
    if (current.archivedAt) return toCustomer(current);
    return toCustomer(await this.customers.update(id, { archivedAt: new Date() }));
  }

  count(): Promise<CustomerCount> {
    return this.customers.countByState();
  }

  private async findOrThrow(id: string): Promise<CustomerRow> {
    const row = await this.customers.findById(id);
    if (!row) {
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Customer not found' });
    }
    return row;
  }
}

function buildWhere({ search, includeArchived }: ListCustomersQueryDto): Prisma.CustomerWhereInput {
  const where: Prisma.CustomerWhereInput = includeArchived ? {} : { archivedAt: null };
  if (!search) return where;

  const customerNo = parseCustomerCode(search);
  where.OR = [
    { name: { contains: search, mode: 'insensitive' } },
    { email: { contains: search, mode: 'insensitive' } },
    { phone: { contains: search } },
    ...(customerNo === undefined ? [] : [{ customerNo }]),
  ];
  return where;
}

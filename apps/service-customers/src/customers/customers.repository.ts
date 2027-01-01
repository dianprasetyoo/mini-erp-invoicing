import { Injectable } from '@nestjs/common';
import type { Customer, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CustomersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(params: {
    where: Prisma.CustomerWhereInput;
    orderBy: Prisma.CustomerOrderByWithRelationInput;
    skip: number;
    take: number;
  }): Promise<{ rows: Customer[]; total: number }> {
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.customer.findMany({
        where: params.where,
        // customerNo as tie-breaker keeps pages stable when names or dates repeat
        orderBy: [params.orderBy, { customerNo: 'asc' }],
        skip: params.skip,
        take: params.take,
      }),
      this.prisma.customer.count({ where: params.where }),
    ]);
    return { rows, total };
  }

  findById(id: string): Promise<Customer | null> {
    return this.prisma.customer.findUnique({ where: { id } });
  }

  create(data: Prisma.CustomerCreateInput): Promise<Customer> {
    return this.prisma.customer.create({ data });
  }

  update(id: string, data: Prisma.CustomerUpdateInput): Promise<Customer> {
    return this.prisma.customer.update({ where: { id }, data });
  }

  async countByState(): Promise<{ active: number; archived: number }> {
    const [active, archived] = await this.prisma.$transaction([
      this.prisma.customer.count({ where: { archivedAt: null } }),
      this.prisma.customer.count({ where: { archivedAt: { not: null } } }),
    ]);
    return { active, archived };
  }
}

import { ApiProperty } from '@nestjs/swagger';
import type { Customer, Paginated } from '@mini-erp/contracts';
import { PaginationMetaResponse } from '../../common/pagination/pagination.js';
import type { CustomerCount } from '../customers.service.js';

export class CustomerResponse implements Customer {
  @ApiProperty({ example: '01940000-0000-7000-8001-000000000001' })
  id!: string;

  @ApiProperty({ example: 'CUST-00001' })
  customerCode!: string;

  @ApiProperty({ example: 'PT Samudra Logistik' })
  name!: string;

  @ApiProperty({ type: String, nullable: true, example: 'finance@samudra.co.id' })
  email!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '+62 21 555 0101' })
  phone!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Jl. Pelabuhan No. 12, Jakarta Utara' })
  address!: string | null;

  @ApiProperty({ type: String, nullable: true, example: null, description: 'Set when archived' })
  archivedAt!: string | null;

  @ApiProperty({ example: '2027-01-01T08:00:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: '2027-01-01T08:00:00.000Z' })
  updatedAt!: string;
}

export class CustomerListResponse implements Paginated<Customer> {
  @ApiProperty({ type: [CustomerResponse] })
  data!: CustomerResponse[];

  @ApiProperty({ type: PaginationMetaResponse })
  meta!: PaginationMetaResponse;
}

export class CustomerCountResponse implements CustomerCount {
  @ApiProperty({ example: 9 })
  active!: number;

  @ApiProperty({ example: 1 })
  archived!: number;
}

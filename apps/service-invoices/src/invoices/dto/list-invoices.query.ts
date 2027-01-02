import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { INVOICE_STATUSES, type InvoiceStatus } from '@mini-erp/contracts';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination/pagination.js';
import { IsCalendarDate, trim } from './validators.js';

export const INVOICE_SORT_FIELDS = ['issueDate', 'dueDate', 'invoiceNo', 'totalAmount'] as const;
export type InvoiceSortField = (typeof INVOICE_SORT_FIELDS)[number];

// shared by the list and the tab counts, so the numbers on the tabs match the rows below them
export class InvoiceFiltersQueryDto {
  @ApiPropertyOptional({ description: 'Matches the invoice number (INV-000123) or customer name' })
  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ example: '01940000-0000-7000-8001-000000000001' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({ example: '2027-01-01', description: 'Issue date on or after, YYYY-MM-DD' })
  @IsOptional()
  @IsCalendarDate()
  issueDateFrom?: string;

  @ApiPropertyOptional({
    example: '2027-01-31',
    description: 'Issue date on or before, YYYY-MM-DD',
  })
  @IsOptional()
  @IsCalendarDate()
  issueDateTo?: string;
}

export class ListInvoicesQueryDto extends IntersectionType(
  PaginationQueryDto,
  InvoiceFiltersQueryDto,
) {
  @ApiPropertyOptional({ enum: INVOICE_STATUSES })
  @IsOptional()
  @IsIn(INVOICE_STATUSES)
  status?: InvoiceStatus;

  @ApiPropertyOptional({
    type: Boolean,
    default: false,
    description: 'Only SENT invoices whose due date is before today',
  })
  // query strings are always text; anything other than true/false is left for IsBoolean to reject
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsOptional()
  @IsBoolean()
  overdue = false;

  @ApiPropertyOptional({ enum: INVOICE_SORT_FIELDS, default: 'issueDate' })
  @IsOptional()
  @IsIn(INVOICE_SORT_FIELDS)
  sort: InvoiceSortField = 'issueDate';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'desc';
}

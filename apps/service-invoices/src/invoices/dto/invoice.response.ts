import { ApiProperty } from '@nestjs/swagger';
import {
  INVOICE_STATUSES,
  type InvoiceCounts,
  type InvoiceDetail,
  type InvoiceItem,
  type InvoiceStatus,
  type InvoiceStatusChange,
  type InvoiceSummary,
  type Paginated,
} from '@mini-erp/contracts';
import { PaginationMetaResponse } from '../../common/pagination/pagination.js';

export class InvoiceItemResponse implements InvoiceItem {
  @ApiProperty({ example: '01940000-0000-7000-8003-000000000001' })
  id!: string;

  @ApiProperty({ example: 'Sea freight Jakarta - Surabaya (20ft container)' })
  description!: string;

  @ApiProperty({ example: 2 })
  quantity!: number;

  @ApiProperty({ example: '1500000.00' })
  unitPrice!: string;

  @ApiProperty({ example: '3000000.00', description: 'quantity x unitPrice' })
  amount!: string;
}

export class InvoiceSummaryResponse implements InvoiceSummary {
  @ApiProperty({ example: '01940000-0000-7000-8002-000000000001' })
  id!: string;

  @ApiProperty({ example: 'INV-000001' })
  invoiceNumber!: string;

  @ApiProperty({ example: '01940000-0000-7000-8001-000000000001' })
  customerId!: string;

  @ApiProperty({ example: 'PT Samudra Logistik', description: 'Copied when the invoice was made' })
  customerName!: string;

  @ApiProperty({ enum: INVOICE_STATUSES, example: 'DRAFT' })
  status!: InvoiceStatus;

  @ApiProperty({ example: false, description: 'SENT and past the due date' })
  isOverdue!: boolean;

  @ApiProperty({ example: '2027-01-02' })
  issueDate!: string;

  @ApiProperty({ example: '2027-02-01' })
  dueDate!: string;

  @ApiProperty({ example: '3000000.00' })
  totalAmount!: string;

  @ApiProperty({ example: '2027-01-02T08:00:00.000Z' })
  createdAt!: string;
}

export class InvoiceDetailResponse extends InvoiceSummaryResponse implements InvoiceDetail {
  @ApiProperty({ type: String, nullable: true, example: 'Payment to BCA 123-456-7890' })
  notes!: string | null;

  @ApiProperty({ example: '01940000-0000-7000-8000-000000000001' })
  createdById!: string;

  @ApiProperty({ example: '2027-01-02T08:00:00.000Z' })
  updatedAt!: string;

  @ApiProperty({ type: [InvoiceItemResponse] })
  items!: InvoiceItemResponse[];

  @ApiProperty({
    enum: INVOICE_STATUSES,
    isArray: true,
    example: ['SENT', 'CANCELLED'],
    description: 'Statuses this invoice can move to now, for picking which buttons to show',
  })
  allowedTransitions!: InvoiceStatus[];
}

export class InvoiceListResponse implements Paginated<InvoiceSummary> {
  @ApiProperty({ type: [InvoiceSummaryResponse] })
  data!: InvoiceSummaryResponse[];

  @ApiProperty({ type: PaginationMetaResponse })
  meta!: PaginationMetaResponse;
}

export class InvoiceCountsResponse implements InvoiceCounts {
  @ApiProperty({ example: 25 })
  all!: number;

  @ApiProperty({ example: 5 })
  DRAFT!: number;

  @ApiProperty({ example: 7 })
  SENT!: number;

  @ApiProperty({ example: 10 })
  PAID!: number;

  @ApiProperty({ example: 3 })
  CANCELLED!: number;

  @ApiProperty({
    example: 3,
    description: 'SENT invoices past their due date, also counted in SENT',
  })
  overdue!: number;
}

export class InvoiceStatusChangeResponse implements InvoiceStatusChange {
  @ApiProperty({ example: '01940000-0000-7000-8004-000000000001' })
  id!: string;

  @ApiProperty({
    enum: INVOICE_STATUSES,
    nullable: true,
    example: 'DRAFT',
    description: 'null on the first row, when the invoice was created',
  })
  fromStatus!: InvoiceStatus | null;

  @ApiProperty({ enum: INVOICE_STATUSES, example: 'SENT' })
  toStatus!: InvoiceStatus;

  @ApiProperty({ type: String, nullable: true, example: 'Sent to finance@samudra.co.id' })
  note!: string | null;

  @ApiProperty({ example: '01940000-0000-7000-8000-000000000001' })
  changedById!: string;

  @ApiProperty({ example: '2027-01-02T08:00:00.000Z' })
  changedAt!: string;
}

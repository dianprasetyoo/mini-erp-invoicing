import { ApiProperty } from '@nestjs/swagger';
import type {
  InvoiceStats,
  InvoiceStatus,
  MonthlyRevenue,
  OverdueAgeBucket,
  OverdueAging,
  TopCustomer,
} from '@mini-erp/contracts';
import { InvoiceSummaryResponse } from '../invoices/dto/invoice.response.js';

class MonthlyRevenueResponse implements MonthlyRevenue {
  @ApiProperty({ example: '2027-01' })
  month!: string;

  @ApiProperty({ example: '12500000.00' })
  revenue!: string;
}

class OverdueAgingResponse implements OverdueAging {
  @ApiProperty({ enum: ['1-30', '31-60', '61+'], description: 'Days past the due date' })
  bucket!: OverdueAgeBucket;

  @ApiProperty({ example: 2 })
  count!: number;

  @ApiProperty({ example: '5000000.00' })
  amount!: string;
}

class OverdueResponse {
  @ApiProperty({ example: 3 })
  count!: number;

  @ApiProperty({ example: '7500000.00' })
  amount!: string;

  @ApiProperty({ type: [OverdueAgingResponse], description: 'Always the three buckets, in order' })
  aging!: OverdueAgingResponse[];
}

class TopCustomerResponse implements TopCustomer {
  @ApiProperty({ format: 'uuid' })
  customerId!: string;

  @ApiProperty({
    example: 'PT Nusantara Shipping',
    description: 'Name on their latest paid invoice',
  })
  customerName!: string;

  @ApiProperty({ example: 4 })
  paidInvoiceCount!: number;

  @ApiProperty({ example: '42000000.00' })
  revenue!: string;
}

export class InvoiceStatsResponse implements InvoiceStats {
  @ApiProperty({ example: 25 })
  invoiceCount!: number;

  @ApiProperty({ example: { DRAFT: 5, SENT: 7, PAID: 10, CANCELLED: 3 } })
  countByStatus!: Record<InvoiceStatus, number>;

  @ApiProperty({ example: '85000000.00', description: 'Sum of PAID invoices' })
  revenue!: string;

  @ApiProperty({ example: '32000000.00', description: 'Sum of SENT invoices, still to be paid' })
  outstanding!: string;

  @ApiProperty({ type: OverdueResponse, description: 'SENT invoices past their due date' })
  overdue!: OverdueResponse;

  @ApiProperty({
    type: [MonthlyRevenueResponse],
    description: 'Last 6 months, oldest first, by the month the invoice was marked paid (UTC)',
  })
  revenueTrend!: MonthlyRevenueResponse[];

  @ApiProperty({ type: [InvoiceSummaryResponse], description: 'The 5 newest invoices' })
  recentInvoices!: InvoiceSummaryResponse[];

  @ApiProperty({ type: [TopCustomerResponse], description: 'Top 5 customers by PAID revenue' })
  topCustomers!: TopCustomerResponse[];
}

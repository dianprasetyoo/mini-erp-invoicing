import { Controller, Get, Req, Res } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AccessTokenVerifier } from '../proxy/access-token.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(
    private readonly tokens: AccessTokenVerifier,
    private readonly dashboard: DashboardService,
  ) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Everything the dashboard shows, in one call',
    description:
      'The gateway asks service-invoices (GET /stats/summary) and service-customers ' +
      '(GET /customers/count) at the same time and merges the answers. ' +
      'Needs dashboard.read and customer.read.',
  })
  @ApiOkResponse({
    schema: {
      example: {
        invoiceCount: 25,
        countByStatus: { DRAFT: 5, SENT: 7, PAID: 10, CANCELLED: 3 },
        revenue: '207275000.00',
        outstanding: '169350000.00',
        overdue: {
          count: 3,
          amount: '80575000.00',
          aging: [
            { bucket: '1-30', count: 3, amount: '80575000.00' },
            { bucket: '31-60', count: 0, amount: '0.00' },
            { bucket: '61+', count: 0, amount: '0.00' },
          ],
        },
        revenueTrend: [
          { month: '2026-12', revenue: '81700000.00' },
          { month: '2027-01', revenue: '0.00' },
        ],
        recentInvoices: [
          {
            id: '01940000-0000-7000-8002-000000000025',
            invoiceNumber: 'INV-000025',
            customerId: '01940000-0000-7000-8001-000000000007',
            customerName: 'CV Laut Biru',
            status: 'DRAFT',
            isOverdue: false,
            issueDate: '2027-01-01',
            dueDate: '2027-01-31',
            totalAmount: '4500000.00',
            createdAt: '2027-01-01T00:00:00.000Z',
          },
        ],
        topCustomers: [
          {
            customerId: '01940000-0000-7000-8001-000000000007',
            customerName: 'CV Laut Biru',
            paidInvoiceCount: 2,
            revenue: '61925000.00',
          },
        ],
        customers: { active: 9, archived: 1 },
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Missing, invalid or expired access token' })
  @ApiForbiddenResponse({ description: 'The user lacks dashboard.read or customer.read' })
  @ApiServiceUnavailableResponse({ description: 'One of the services could not be reached' })
  async summary(@Req() req: Request, @Res() res: Response): Promise<void> {
    const user = await this.tokens.verify(req.header('authorization'));
    const { status, body } = await this.dashboard.summary(user);
    res.status(status).type('application/json').send(body);
  }
}

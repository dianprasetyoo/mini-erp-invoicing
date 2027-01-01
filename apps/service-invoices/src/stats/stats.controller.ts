import { Controller, Get } from '@nestjs/common';
import { ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permission } from '@mini-erp/contracts';
import { RequirePermission } from '../common/decorators/require-permission.decorator.js';
import { InvoiceStatsResponse } from './stats.response.js';
import { StatsService } from './stats.service.js';

// only the gateway's dashboard calls this; the browser reaches it through GET /dashboard/summary
@ApiTags('Stats')
@Controller('stats')
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  @Get('summary')
  @RequirePermission(Permission.DASHBOARD_READ)
  @ApiOperation({ summary: 'Invoice numbers for the dashboard' })
  @ApiOkResponse({ type: InvoiceStatsResponse })
  @ApiForbiddenResponse({ description: 'The user lacks dashboard.read' })
  summary(): Promise<InvoiceStatsResponse> {
    return this.stats.summary();
  }
}

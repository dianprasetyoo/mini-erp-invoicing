import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Check that the service is up' })
  @ApiOkResponse({ schema: { example: { status: 'ok', service: 'service-customers' } } })
  check(): { status: 'ok'; service: string } {
    return { status: 'ok', service: 'service-customers' };
  }
}

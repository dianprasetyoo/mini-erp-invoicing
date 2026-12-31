import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Check that the gateway is up' })
  @ApiOkResponse({ schema: { example: { status: 'ok', service: 'api-gateway' } } })
  check(): { status: 'ok'; service: string } {
    return { status: 'ok', service: 'api-gateway' };
  }
}

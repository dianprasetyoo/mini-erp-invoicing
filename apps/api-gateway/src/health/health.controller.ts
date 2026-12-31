import { Controller, Get, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GatewayHeader } from '@mini-erp/contracts';
import type { Response } from 'express';
import type { Env } from '../config/env.validation.js';
import { ProxyService } from '../proxy/proxy.service.js';

type ServiceStatus = 'up' | 'down';

interface HealthReport {
  status: 'ok' | 'degraded';
  services: Record<string, ServiceStatus>;
}

const example = (status: HealthReport['status'], customers: ServiceStatus): HealthReport => ({
  status,
  services: { gateway: 'up', auth: 'up', customers, invoices: 'up' },
});

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly proxy: ProxyService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Check the gateway and every service behind it' })
  @ApiOkResponse({ description: 'Everything is up', schema: { example: example('ok', 'up') } })
  @ApiServiceUnavailableResponse({
    description: 'At least one service is down',
    schema: { example: example('degraded', 'down') },
  })
  async check(@Res({ passthrough: true }) res: Response): Promise<HealthReport> {
    const names = Object.keys(this.proxy.services);
    const statuses = await Promise.all(names.map((name) => this.ping(name)));

    const services: Record<string, ServiceStatus> = { gateway: 'up' };
    names.forEach((name, i) => (services[name] = statuses[i] ?? 'down'));

    const allUp = statuses.every((status) => status === 'up');
    res.status(allUp ? 200 : 503);
    return { status: allUp ? 'ok' : 'degraded', services };
  }

  private async ping(name: string): Promise<ServiceStatus> {
    try {
      const response = await fetch(`${this.proxy.services[name]}/health`, {
        headers: { [GatewayHeader.SECRET]: this.config.get('GATEWAY_SECRET', { infer: true }) },
        signal: AbortSignal.timeout(2000),
      });
      return response.ok ? 'up' : 'down';
    } catch {
      return 'down';
    }
  }
}

import { Controller, Get, NotFoundException, Param, VERSION_NEUTRAL } from '@nestjs/common';
import { ApiExcludeController, type OpenAPIObject } from '@nestjs/swagger';
import { ErrorCode } from '@mini-erp/contracts';
import { ProxyService } from '../proxy/proxy.service.js';

// the browser can't reach the services, so the gateway hands their OpenAPI docs to Swagger UI
@ApiExcludeController()
@Controller({ path: 'specs', version: VERSION_NEUTRAL })
export class DocsController {
  constructor(private readonly proxy: ProxyService) {}

  @Get(':service')
  async spec(@Param('service') service: string): Promise<OpenAPIObject> {
    const baseUrl = this.proxy.services[service];
    if (!baseUrl) {
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Unknown service' });
    }

    const response = await fetch(`${baseUrl}/docs-json`, {
      signal: AbortSignal.timeout(5000),
    }).catch(() => undefined);
    if (!response?.ok) {
      return {
        openapi: '3.0.0',
        info: { title: `${service} service is down`, version: '-' },
        paths: {},
      };
    }

    const spec = (await response.json()) as OpenAPIObject;
    return {
      ...spec,
      // "Try it out" goes through the gateway, with the user's token instead of the gateway secret
      servers: [{ url: '/api/v1' }],
      components: { ...spec.components, securitySchemes: bearerScheme },
      security: [{ bearer: [] }],
    };
  }
}

export const bearerScheme = {
  bearer: { type: 'http' as const, scheme: 'bearer', bearerFormat: 'JWT' },
};

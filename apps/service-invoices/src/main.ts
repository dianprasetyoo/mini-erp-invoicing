import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { GatewayHeader, PERMISSIONS } from '@mini-erp/contracts';
import { AppModule } from './app.module.js';
import { createValidationPipe } from './common/validation.js';
import type { Env } from './config/env.validation.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.useGlobalPipes(createValidationPipe());
  app.enableShutdownHooks();

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Invoices service')
      .setDescription('Invoices, line items, status history and stats')
      .setVersion('1.0')
      // lets "Try it out" work when calling the service directly: fill in what the gateway
      // would normally send. The gateway swaps these for a bearer token in its own docs
      .addApiKey(
        {
          type: 'apiKey',
          in: 'header',
          name: GatewayHeader.SECRET,
          description: 'GATEWAY_SECRET from .env',
        },
        'gateway-secret',
      )
      .addApiKey(
        {
          type: 'apiKey',
          in: 'header',
          name: GatewayHeader.USER_ID,
          description: 'Any user id, e.g. 01940000-0000-7000-8000-000000000001 (admin)',
        },
        'user-id',
      )
      .addApiKey(
        {
          type: 'apiKey',
          in: 'header',
          name: GatewayHeader.USER_PERMISSIONS,
          description: `Comma separated, e.g. ${PERMISSIONS.join(',')}`,
        },
        'user-permissions',
      )
      .addSecurityRequirements({ 'gateway-secret': [], 'user-id': [], 'user-permissions': [] })
      .build(),
  );
  // the gateway's Swagger UI reads /docs-json from here
  SwaggerModule.setup('docs', app, document);

  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  Logger.log(`service-invoices listening on http://localhost:${port}`, 'Bootstrap');
}

void bootstrap();

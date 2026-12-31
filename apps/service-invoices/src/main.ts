import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { GatewayHeader } from '@mini-erp/contracts';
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
      // lets "Try it out" work when calling the service directly, the gateway drops it from its docs
      .addApiKey({ type: 'apiKey', in: 'header', name: GatewayHeader.SECRET }, 'gateway-secret')
      .addSecurityRequirements('gateway-secret')
      .build(),
  );
  // the gateway's Swagger UI reads /docs-json from here
  SwaggerModule.setup('docs', app, document);

  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  Logger.log(`service-invoices listening on http://localhost:${port}`, 'Bootstrap');
}

void bootstrap();

import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication): void {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Mini ERP gateway')
      .setDescription('Endpoints the gateway answers itself, like health and the dashboard')
      .setVersion('1.0')
      .addBearerAuth()
      .build(),
  );

  SwaggerModule.setup('api/docs', app, document, {
    explorer: true,
    swaggerOptions: {
      urls: [
        { name: 'Auth service', url: '/api/specs/auth' },
        { name: 'Customers service', url: '/api/specs/customers' },
        { name: 'Invoices service', url: '/api/specs/invoices' },
        { name: 'Gateway', url: '/api/docs-json' },
      ],
      // keeps the token after a page refresh
      persistAuthorization: true,
    },
  });
}

import { Module } from '@nestjs/common';
import { CustomersClient } from './customers.client.js';
import { InvoicesController } from './invoices.controller.js';
import { InvoicesRepository } from './invoices.repository.js';
import { InvoicesService } from './invoices.service.js';

@Module({
  controllers: [InvoicesController],
  providers: [InvoicesService, InvoicesRepository, CustomersClient],
})
export class InvoicesModule {}

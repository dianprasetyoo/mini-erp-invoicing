import { Module } from '@nestjs/common';
import { CustomersClient } from './customers.client.js';

@Module({
  providers: [CustomersClient],
})
export class InvoicesModule {}

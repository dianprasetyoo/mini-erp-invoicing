import { Module } from '@nestjs/common';
import { CustomersRepository } from './customers.repository.js';
import { CustomersService } from './customers.service.js';

@Module({
  providers: [CustomersService, CustomersRepository],
})
export class CustomersModule {}

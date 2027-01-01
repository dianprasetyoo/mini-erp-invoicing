import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Permission } from '@mini-erp/contracts';
import { RequirePermission } from '../common/decorators/require-permission.decorator.js';
import { CustomersService } from './customers.service.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import {
  CustomerCountResponse,
  CustomerListResponse,
  CustomerResponse,
} from './dto/customer.response.js';
import { ListCustomersQueryDto } from './dto/list-customers.query.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';

@ApiTags('Customers')
@ApiForbiddenResponse({ description: 'The user lacks the permission this endpoint needs' })
@Controller('customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get()
  @RequirePermission(Permission.CUSTOMER_READ)
  @ApiOperation({ summary: 'List customers with search, sorting and pagination' })
  @ApiOkResponse({ type: CustomerListResponse })
  @ApiBadRequestResponse({ description: 'Invalid query parameters' })
  list(@Query() query: ListCustomersQueryDto): Promise<CustomerListResponse> {
    return this.customers.list(query);
  }

  // declared before :id, otherwise "count" would be read as an id
  @Get('count')
  @RequirePermission(Permission.CUSTOMER_READ)
  @ApiOperation({ summary: 'Number of active and archived customers, used by the dashboard' })
  @ApiOkResponse({ type: CustomerCountResponse })
  count(): Promise<CustomerCountResponse> {
    return this.customers.count();
  }

  @Get(':id')
  @RequirePermission(Permission.CUSTOMER_READ)
  @ApiOperation({ summary: 'Get one customer, archived ones included' })
  @ApiOkResponse({ type: CustomerResponse })
  @ApiBadRequestResponse({ description: 'The id is not a UUID' })
  @ApiNotFoundResponse({ description: 'No customer with this id' })
  get(@Param('id', ParseUUIDPipe) id: string): Promise<CustomerResponse> {
    return this.customers.getById(id);
  }

  @Post()
  @RequirePermission(Permission.CUSTOMER_WRITE)
  @ApiOperation({ summary: 'Create a customer' })
  @ApiCreatedResponse({ type: CustomerResponse })
  @ApiBadRequestResponse({ description: 'Validation failed, see details per field' })
  create(@Body() body: CreateCustomerDto): Promise<CustomerResponse> {
    return this.customers.create(body);
  }

  @Patch(':id')
  @RequirePermission(Permission.CUSTOMER_WRITE)
  @ApiOperation({
    summary: 'Update a customer',
    description: 'Only the fields sent are changed. Send null to clear email, phone or address.',
  })
  @ApiOkResponse({ type: CustomerResponse })
  @ApiBadRequestResponse({ description: 'Validation failed, see details per field' })
  @ApiNotFoundResponse({ description: 'No customer with this id' })
  @ApiConflictResponse({ description: 'CUSTOMER_ARCHIVED: archived customers cannot be edited' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateCustomerDto,
  ): Promise<CustomerResponse> {
    return this.customers.update(id, body);
  }

  @Delete(':id')
  @RequirePermission(Permission.CUSTOMER_ARCHIVE)
  @ApiOperation({
    summary: 'Archive a customer',
    description:
      'Customers are never deleted because invoices point at them. Archiving twice is fine.',
  })
  @ApiOkResponse({ type: CustomerResponse, description: 'The archived customer' })
  @ApiNotFoundResponse({ description: 'No customer with this id' })
  archive(@Param('id', ParseUUIDPipe) id: string): Promise<CustomerResponse> {
    return this.customers.archive(id);
  }
}

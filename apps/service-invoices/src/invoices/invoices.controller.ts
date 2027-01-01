import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Permission } from '@mini-erp/contracts';
import { RequirePermission } from '../common/decorators/require-permission.decorator.js';
import { UserId } from '../common/decorators/user-id.decorator.js';
import { UserPermissions } from '../common/decorators/user-permissions.decorator.js';
import { CreateInvoiceDto } from './dto/create-invoice.dto.js';
import { InvoiceDetailResponse, InvoiceListResponse } from './dto/invoice.response.js';
import { ListInvoicesQueryDto } from './dto/list-invoices.query.js';
import { InvoicesService } from './invoices.service.js';

@ApiTags('Invoices')
@ApiForbiddenResponse({ description: 'The user lacks the permission this endpoint needs' })
@Controller('invoices')
export class InvoicesController {
  constructor(private readonly invoices: InvoicesService) {}

  @Post()
  @RequirePermission(Permission.INVOICE_WRITE)
  @ApiOperation({
    summary: 'Create a DRAFT invoice, with or without items',
    description:
      'Totals are calculated here, never taken from the request. The customer is checked in ' +
      'service-customers and its name copied onto the invoice, so customer.read is needed too.',
  })
  @ApiCreatedResponse({ type: InvoiceDetailResponse })
  @ApiBadRequestResponse({ description: 'Validation failed, or the customer does not exist' })
  @ApiConflictResponse({ description: 'CUSTOMER_ARCHIVED: the customer is archived' })
  @ApiServiceUnavailableResponse({ description: 'service-customers could not be reached' })
  create(
    @Body() body: CreateInvoiceDto,
    @UserId() userId: string,
    @UserPermissions() permissions: string[],
  ): Promise<InvoiceDetailResponse> {
    return this.invoices.create(body, { userId, permissions });
  }

  @Get()
  @RequirePermission(Permission.INVOICE_READ)
  @ApiOperation({ summary: 'List invoices with filters, search, sorting and pagination' })
  @ApiOkResponse({ type: InvoiceListResponse })
  @ApiBadRequestResponse({ description: 'Invalid query parameters' })
  list(@Query() query: ListInvoicesQueryDto): Promise<InvoiceListResponse> {
    return this.invoices.list(query);
  }
}

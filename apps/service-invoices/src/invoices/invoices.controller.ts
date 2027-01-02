import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Permission } from '@mini-erp/contracts';
import { RequirePermission } from '../common/decorators/require-permission.decorator.js';
import { UserId } from '../common/decorators/user-id.decorator.js';
import { UserPermissions } from '../common/decorators/user-permissions.decorator.js';
import { ChangeStatusDto } from './dto/change-status.dto.js';
import { CreateInvoiceItemDto } from './dto/create-invoice-item.dto.js';
import { CreateInvoiceDto } from './dto/create-invoice.dto.js';
import {
  InvoiceCountsResponse,
  InvoiceDetailResponse,
  InvoiceListResponse,
  InvoiceStatusChangeResponse,
} from './dto/invoice.response.js';
import { InvoiceFiltersQueryDto, ListInvoicesQueryDto } from './dto/list-invoices.query.js';
import { UpdateInvoiceItemDto } from './dto/update-invoice-item.dto.js';
import { UpdateInvoiceDto } from './dto/update-invoice.dto.js';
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

  // declared before :id so "counts" isn't read as an invoice id
  @Get('counts')
  @RequirePermission(Permission.INVOICE_READ)
  @ApiOperation({
    summary: 'Invoice counts per status plus overdue, for tabs and badges',
    description: 'Takes the same filters as the list, except status.',
  })
  @ApiOkResponse({ type: InvoiceCountsResponse })
  @ApiBadRequestResponse({ description: 'Invalid query parameters' })
  counts(@Query() filters: InvoiceFiltersQueryDto): Promise<InvoiceCountsResponse> {
    return this.invoices.counts(filters);
  }

  @Get(':id')
  @RequirePermission(Permission.INVOICE_READ)
  @ApiOperation({ summary: 'Get one invoice with its items and the statuses it can move to' })
  @ApiOkResponse({ type: InvoiceDetailResponse })
  @ApiBadRequestResponse({ description: 'The id is not a UUID' })
  @ApiNotFoundResponse({ description: 'No invoice with this id' })
  get(@Param('id', ParseUUIDPipe) id: string): Promise<InvoiceDetailResponse> {
    return this.invoices.getById(id);
  }

  @Patch(':id')
  @RequirePermission(Permission.INVOICE_WRITE)
  @ApiOperation({
    summary: 'Change the customer, dates or notes of a DRAFT invoice',
    description:
      'Only the fields sent are changed. A new customer is checked again and its name copied. ' +
      'Items have their own endpoints.',
  })
  @ApiOkResponse({ type: InvoiceDetailResponse })
  @ApiBadRequestResponse({ description: 'Validation failed, or the customer does not exist' })
  @ApiNotFoundResponse({ description: 'No invoice with this id' })
  @ApiConflictResponse({
    description: 'INVOICE_NOT_EDITABLE: not a DRAFT anymore, or CUSTOMER_ARCHIVED',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateInvoiceDto,
    @UserId() userId: string,
    @UserPermissions() permissions: string[],
  ): Promise<InvoiceDetailResponse> {
    return this.invoices.update(id, body, { userId, permissions });
  }

  @Post(':id/items')
  @RequirePermission(Permission.INVOICE_WRITE)
  @ApiOperation({
    summary: 'Add an item to a DRAFT invoice',
    description: 'The total is recalculated.',
  })
  @ApiCreatedResponse({ type: InvoiceDetailResponse, description: 'The invoice with the new item' })
  @ApiBadRequestResponse({ description: 'Validation failed' })
  @ApiNotFoundResponse({ description: 'No invoice with this id' })
  @ApiConflictResponse({ description: 'INVOICE_NOT_EDITABLE: the invoice is not a DRAFT' })
  addItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: CreateInvoiceItemDto,
  ): Promise<InvoiceDetailResponse> {
    return this.invoices.addItem(id, body);
  }

  @Patch(':id/items/:itemId')
  @RequirePermission(Permission.INVOICE_WRITE)
  @ApiOperation({
    summary: 'Change an item of a DRAFT invoice',
    description: 'Only the fields sent are changed. The total is recalculated.',
  })
  @ApiOkResponse({ type: InvoiceDetailResponse })
  @ApiBadRequestResponse({ description: 'Validation failed' })
  @ApiNotFoundResponse({ description: 'No invoice with this id, or no such item on it' })
  @ApiConflictResponse({ description: 'INVOICE_NOT_EDITABLE: the invoice is not a DRAFT' })
  updateItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body() body: UpdateInvoiceItemDto,
  ): Promise<InvoiceDetailResponse> {
    return this.invoices.updateItem(id, itemId, body);
  }

  @Delete(':id/items/:itemId')
  @RequirePermission(Permission.INVOICE_WRITE)
  @ApiOperation({
    summary: 'Remove an item from a DRAFT invoice',
    description: 'The total is recalculated.',
  })
  @ApiOkResponse({ type: InvoiceDetailResponse, description: 'The invoice without the item' })
  @ApiNotFoundResponse({ description: 'No invoice with this id, or no such item on it' })
  @ApiConflictResponse({ description: 'INVOICE_NOT_EDITABLE: the invoice is not a DRAFT' })
  deleteItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
  ): Promise<InvoiceDetailResponse> {
    return this.invoices.deleteItem(id, itemId);
  }

  @Post(':id/send')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(Permission.INVOICE_STATUS_SEND)
  @ApiOperation({
    summary: 'DRAFT -> SENT',
    description: 'Needs at least one item. Items can no longer be changed afterwards.',
  })
  @ApiOkResponse({ type: InvoiceDetailResponse })
  @ApiNotFoundResponse({ description: 'No invoice with this id' })
  @ApiConflictResponse({
    description: 'INVALID_STATUS_TRANSITION: not a DRAFT, or INVOICE_HAS_NO_ITEMS',
  })
  send(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ChangeStatusDto,
    @UserId() userId: string,
  ): Promise<InvoiceDetailResponse> {
    return this.invoices.send(id, body, userId);
  }

  @Post(':id/mark-paid')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(Permission.INVOICE_STATUS_SETTLE)
  @ApiOperation({ summary: 'SENT -> PAID', description: 'PAID is final.' })
  @ApiOkResponse({ type: InvoiceDetailResponse })
  @ApiNotFoundResponse({ description: 'No invoice with this id' })
  @ApiConflictResponse({ description: 'INVALID_STATUS_TRANSITION: the invoice is not SENT' })
  markPaid(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ChangeStatusDto,
    @UserId() userId: string,
  ): Promise<InvoiceDetailResponse> {
    return this.invoices.markPaid(id, body, userId);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(Permission.INVOICE_STATUS_SETTLE)
  @ApiOperation({ summary: 'DRAFT or SENT -> CANCELLED', description: 'CANCELLED is final.' })
  @ApiOkResponse({ type: InvoiceDetailResponse })
  @ApiNotFoundResponse({ description: 'No invoice with this id' })
  @ApiConflictResponse({ description: 'INVALID_STATUS_TRANSITION: already PAID or CANCELLED' })
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ChangeStatusDto,
    @UserId() userId: string,
  ): Promise<InvoiceDetailResponse> {
    return this.invoices.cancel(id, body, userId);
  }

  @Get(':id/history')
  @RequirePermission(Permission.INVOICE_READ)
  @ApiOperation({ summary: 'Every status change of an invoice, oldest first' })
  @ApiOkResponse({ type: [InvoiceStatusChangeResponse] })
  @ApiNotFoundResponse({ description: 'No invoice with this id' })
  history(@Param('id', ParseUUIDPipe) id: string): Promise<InvoiceStatusChangeResponse[]> {
    return this.invoices.history(id);
  }
}

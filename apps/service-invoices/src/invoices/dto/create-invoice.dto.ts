import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CreateInvoiceItemDto } from './create-invoice-item.dto.js';
import { IsCalendarDate, trimOrNull } from './validators.js';

export class CreateInvoiceDto {
  @ApiProperty({ example: '01940000-0000-7000-8001-000000000001' })
  @IsUUID()
  customerId!: string;

  @ApiProperty({ example: '2027-01-02', description: 'YYYY-MM-DD' })
  @IsCalendarDate()
  issueDate!: string;

  @ApiProperty({ example: '2027-02-01', description: 'YYYY-MM-DD, on or after issueDate' })
  @IsCalendarDate()
  dueDate!: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'Payment to BCA 123-456-7890' })
  @Transform(trimOrNull)
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;

  @ApiPropertyOptional({
    type: [CreateInvoiceItemDto],
    description: 'Can be empty: a draft may be saved first and filled in later',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceItemDto)
  items: CreateInvoiceItemDto[] = [];
}

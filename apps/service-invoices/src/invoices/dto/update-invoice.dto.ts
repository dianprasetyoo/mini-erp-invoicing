import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsUUID, MaxLength, ValidateIf } from 'class-validator';
import { IsCalendarDate, trimOrNull } from './validators.js';

// only what's sent changes; items have their own endpoints
export class UpdateInvoiceDto {
  // customer and dates can be left out, but not cleared
  @ApiPropertyOptional({ example: '01940000-0000-7000-8001-000000000002' })
  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({ example: '2027-01-02', description: 'YYYY-MM-DD' })
  @ValidateIf((_, value) => value !== undefined)
  @IsCalendarDate()
  issueDate?: string;

  @ApiPropertyOptional({ example: '2027-02-01', description: 'YYYY-MM-DD, on or after issueDate' })
  @ValidateIf((_, value) => value !== undefined)
  @IsCalendarDate()
  dueDate?: string;

  @ApiPropertyOptional({ type: String, nullable: true, description: 'Send null to clear it' })
  @Transform(trimOrNull)
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { IsMoney, trim } from './validators.js';

// only what's sent changes, nothing can be cleared
export class UpdateInvoiceItemDto {
  @ApiPropertyOptional({ example: 'Sea freight Jakarta - Surabaya (40ft container)' })
  @Transform(trim)
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  description?: string;

  @ApiPropertyOptional({ example: 3, minimum: 1, maximum: 1_000_000 })
  @Type(() => Number)
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  quantity?: number;

  @ApiPropertyOptional({ type: String, example: '1750000.00', description: 'At most 2 decimals' })
  @ValidateIf((_, value) => value !== undefined)
  @IsMoney()
  unitPrice?: string;
}

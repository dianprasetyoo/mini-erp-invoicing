import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';
import { IsMoney, trim } from './validators.js';

export class CreateInvoiceItemDto {
  @ApiProperty({ example: 'Sea freight Jakarta - Surabaya (20ft container)', maxLength: 255 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  description!: string;

  @ApiProperty({ example: 2, minimum: 1, maximum: 1_000_000 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  quantity!: number;

  @ApiProperty({ type: String, example: '1500000.00', description: 'At most 2 decimals' })
  @IsMoney()
  unitPrice!: string;
}

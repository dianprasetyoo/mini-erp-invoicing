import { ApiProperty } from '@nestjs/swagger';
import { Permission, type UserProfile } from '@mini-erp/contracts';

export class UserProfileResponse implements UserProfile {
  @ApiProperty({ example: '01940000-0000-7000-8000-000000000001' })
  id!: string;

  @ApiProperty({ example: 'Ayu Lestari' })
  fullName!: string;

  @ApiProperty({ example: 'admin@minierp.test' })
  email!: string;

  @ApiProperty({ example: 'ADMIN' })
  role!: string;

  @ApiProperty({ enum: Permission, isArray: true, example: ['invoice.read', 'invoice.write'] })
  permissions!: Permission[];
}

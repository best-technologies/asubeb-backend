import { ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { IsIn, IsOptional } from 'class-validator';

export class UpgradeOfficerDto {
  @ApiPropertyOptional({
    description: 'Target admin role for the officer (defaults to SUBEB_ADMIN)',
    enum: [UserRole.SUBEB_ADMIN, UserRole.SUPER_ADMIN],
    example: UserRole.SUBEB_ADMIN,
  })
  @IsOptional()
  @IsIn([UserRole.SUBEB_ADMIN, UserRole.SUPER_ADMIN])
  targetRole?: UserRole;
}

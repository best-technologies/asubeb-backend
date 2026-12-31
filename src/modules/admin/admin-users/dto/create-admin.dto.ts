import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAdminDto {
  @ApiProperty({
    description: 'First name of the administrator',
    example: 'Jane',
  })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({
    description: 'Last name of the administrator',
    example: 'Doe',
  })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({
    description: 'Email address of the administrator',
    example: 'admin@asubeb.gov.ng',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'Role to assign to the new administrator',
    enum: [UserRole.SUPER_ADMIN, UserRole.SUBEB_ADMIN],
    example: UserRole.SUBEB_ADMIN,
  })
  @IsIn([UserRole.SUPER_ADMIN, UserRole.SUBEB_ADMIN])
  role: UserRole;

  @ApiPropertyOptional({
    description: 'Optional profile picture URL',
    example: 'https://...',
  })
  @IsOptional()
  @IsString()
  profilePicture?: string;
}

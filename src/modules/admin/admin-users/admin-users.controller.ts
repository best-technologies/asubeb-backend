import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RolesGuard } from '../../auth/roles.guard';
import { Roles } from '../../auth/roles.decorator';
import { AdminUsersService } from './admin-users.service';
import { CreateAdminDto, UpgradeOfficerDto } from './dto';

@ApiTags('admin-users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin/admins')
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'SUBEB_ADMIN')
  @ApiOperation({ summary: 'List administrators in the current state' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'role', required: false, enum: ['SUPER_ADMIN', 'SUBEB_ADMIN'] })
  @ApiResponse({ status: 200, description: 'Admins retrieved successfully' })
  async getAdmins(
    @Request() req: any,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('search') search?: string,
    @Query('role') role?: string,
  ) {
    return this.adminUsersService.getAdmins(req.user, page, limit, search, role);
  }

  @Post()
  @Roles('SUPER_ADMIN', 'SUBEB_ADMIN')
  @ApiOperation({
    summary: 'Create a new administrator (SUPER_ADMIN can create SUPER_ADMIN or SUBEB_ADMIN; SUBEB_ADMIN can create SUBEB_ADMIN)',
  })
  @ApiBody({ type: CreateAdminDto })
  @ApiResponse({ status: 201, description: 'Administrator created successfully' })
  async createAdmin(@Body() dto: CreateAdminDto, @Request() req: any) {
    return this.adminUsersService.createAdmin(dto, req.user);
  }

  @Patch('upgrade-officer/:officerId')
  @Roles('SUPER_ADMIN', 'SUBEB_ADMIN')
  @ApiOperation({
    summary: 'Upgrade an existing SUBEB officer to SUBEB_ADMIN (or SUPER_ADMIN if requested by a SUPER_ADMIN)',
  })
  @ApiParam({ name: 'officerId', description: 'SubebOfficer ID or User ID of the officer' })
  @ApiBody({ type: UpgradeOfficerDto, required: false })
  @ApiResponse({ status: 200, description: 'Officer upgraded successfully' })
  async upgradeOfficer(
    @Param('officerId') officerId: string,
    @Body() dto: UpgradeOfficerDto,
    @Request() req: any,
  ) {
    return this.adminUsersService.upgradeOfficer(officerId, dto || {}, req.user);
  }
}

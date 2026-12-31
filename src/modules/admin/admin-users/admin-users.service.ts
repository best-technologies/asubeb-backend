import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { PrismaService } from '../../../prisma/prisma.service';
import { MailService } from '../../../common/mailer/mail.service';
import { AuditLogService } from '../audit-log/audit-log.service';
import { ResponseHelper } from '../../../common/helpers/response.helper';
import { CreateAdminDto, UpgradeOfficerDto } from './dto';

@Injectable()
export class AdminUsersService {
  private readonly logger = new Logger(AdminUsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly auditLogService: AuditLogService,
  ) {}

  private getRoleLabel(role: UserRole): 'Super Admin' | 'SUBEB Admin' {
    return role === UserRole.SUPER_ADMIN ? 'Super Admin' : 'SUBEB Admin';
  }

  private generateTempPassword(): string {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const digits = '23456789';
    const special = '!@#$%&*';
    const all = upper + lower + digits + special;

    const pick = (charset: string) =>
      charset[crypto.randomBytes(1)[0] % charset.length];

    const chars = [pick(upper), pick(lower), pick(digits), pick(special)];
    while (chars.length < 12) {
      chars.push(pick(all));
    }

    // Fisher-Yates shuffle using crypto random bytes
    for (let i = chars.length - 1; i > 0; i--) {
      const j = crypto.randomBytes(1)[0] % (i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    return chars.join('');
  }

  private getLoginUrl(): string {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    return `${frontendUrl.replace(/\/$/, '')}/login`;
  }

  private async resolveActingUser(currentUser: any) {
    if (!currentUser?.id) {
      throw new ForbiddenException('Authenticated user not found.');
    }

    const actingUser = await this.prisma.user.findUnique({
      where: { id: currentUser.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        stateId: true,
        isActive: true,
      },
    });

    if (!actingUser || !actingUser.isActive) {
      throw new ForbiddenException('Your account is not active or could not be found.');
    }

    return actingUser;
  }

  async getAdmins(
    currentUser: any,
    page: number = 1,
    limit: number = 10,
    search?: string,
    role?: string,
  ) {
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.max(1, Math.min(100, Number(limit) || 10));
    const skip = (pageNum - 1) * limitNum;

    let stateId = currentUser?.stateId;
    if (!stateId && currentUser?.id) {
      const actingUser = await this.prisma.user.findUnique({
        where: { id: currentUser.id },
        select: { stateId: true },
      });
      stateId = actingUser?.stateId;
    }

    const allowedAdminRoles: UserRole[] = [UserRole.SUPER_ADMIN, UserRole.SUBEB_ADMIN];
    const whereClause: any = {};

    if (stateId) {
      whereClause.stateId = stateId;
    }

    if (role && allowedAdminRoles.includes(role.toUpperCase() as UserRole)) {
      whereClause.role = role.toUpperCase() as UserRole;
    } else {
      whereClause.role = { in: allowedAdminRoles };
    }

    if (search && search.trim()) {
      const q = search.trim();
      whereClause.OR = [
        { firstName: { contains: q, mode: 'insensitive' } },
        { lastName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ];
    }

    try {
      const [admins, total] = await Promise.all([
        this.prisma.user.findMany({
          where: whereClause,
          skip,
          take: limitNum,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            email: true,
            username: true,
            firstName: true,
            lastName: true,
            role: true,
            isActive: true,
            profilePicture: true,
            createdAt: true,
            updatedAt: true,
            subebOfficer: {
              select: {
                id: true,
                officerId: true,
                lga: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        }),
        this.prisma.user.count({ where: whereClause }),
      ]);

      const mappedAdmins = admins.map((u) => ({
        ...u,
        upgradedFromOfficer: Boolean(u.subebOfficer),
      }));

      const totalPages = Math.ceil(total / limitNum);

      return ResponseHelper.success('Admins retrieved successfully', mappedAdmins, {
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages,
          hasNextPage: pageNum < totalPages,
          hasPreviousPage: pageNum > 1,
        },
      });
    } catch (error: any) {
      this.logger.error(`Failed to fetch admins: ${error?.message ?? error}`);
      throw new InternalServerErrorException('Failed to fetch administrators');
    }
  }

  async createAdmin(dto: CreateAdminDto, currentUser: any) {
    const actingUser = await this.resolveActingUser(currentUser);

    if (
      actingUser.role !== UserRole.SUPER_ADMIN &&
      actingUser.role !== UserRole.SUBEB_ADMIN
    ) {
      throw new ForbiddenException('You do not have permission to create administrators.');
    }

    if (
      dto.role === UserRole.SUPER_ADMIN &&
      actingUser.role !== UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenException('Only a Super Admin can create another Super Admin.');
    }

    if (
      dto.role !== UserRole.SUPER_ADMIN &&
      dto.role !== UserRole.SUBEB_ADMIN
    ) {
      throw new BadRequestException('Invalid administrator role.');
    }

    const normalizedEmail = dto.email.trim().toLowerCase();

    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: normalizedEmail, mode: 'insensitive' } },
          { username: { equals: normalizedEmail, mode: 'insensitive' } },
        ],
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('A user with this email already exists.');
    }

    const tempPassword = this.generateTempPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, 10);
    const firstName = dto.firstName.trim();
    const lastName = dto.lastName.trim();

    const newUser = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        username: normalizedEmail,
        password: hashedPassword,
        firstName,
        lastName,
        role: dto.role,
        stateId: actingUser.stateId,
        profilePicture: dto.profilePicture || null,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        profilePicture: true,
        stateId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const roleLabel = this.getRoleLabel(dto.role);
    const createdByName =
      `${actingUser.firstName || ''} ${actingUser.lastName || ''}`.trim() || actingUser.email;

    let emailSent = false;
    try {
      await this.mailService.sendAdminWelcomeEmail(newUser.email, {
        firstName: newUser.firstName || firstName,
        lastName: newUser.lastName || lastName,
        email: newUser.email,
        password: tempPassword,
        roleLabel,
        createdByName,
        loginUrl: this.getLoginUrl(),
      });
      emailSent = true;
    } catch (emailError: any) {
      this.logger.warn(
        `Welcome email failed for new admin ${newUser.email}: ${emailError?.message || emailError}`,
      );
    }

    await this.auditLogService.createLog(
      actingUser.id,
      'CREATE_ADMIN',
      {
        targetUserId: newUser.id,
        email: newUser.email,
        name: `${newUser.firstName || ''} ${newUser.lastName || ''}`.trim(),
        targetRole: newUser.role,
        createdByRole: actingUser.role,
        emailSent,
      },
      'Admin Management',
      newUser.id,
    );

    return ResponseHelper.created(`${roleLabel} created successfully`, {
      user: newUser,
      tempPassword,
      emailSent,
    });
  }

  async upgradeOfficer(
    officerId: string,
    dto: UpgradeOfficerDto,
    currentUser: any,
  ) {
    const actingUser = await this.resolveActingUser(currentUser);
    const targetRole = dto?.targetRole || UserRole.SUBEB_ADMIN;

    if (
      actingUser.role !== UserRole.SUPER_ADMIN &&
      actingUser.role !== UserRole.SUBEB_ADMIN
    ) {
      throw new ForbiddenException('You do not have permission to upgrade officers.');
    }

    if (
      targetRole === UserRole.SUPER_ADMIN &&
      actingUser.role !== UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenException('Only a Super Admin can upgrade a user to Super Admin.');
    }

    if (
      targetRole !== UserRole.SUBEB_ADMIN &&
      targetRole !== UserRole.SUPER_ADMIN
    ) {
      throw new BadRequestException('Invalid target admin role.');
    }

    const officer = await this.prisma.subebOfficer.findFirst({
      where: {
        OR: [{ id: officerId }, { userId: officerId }],
      },
      include: {
        user: true,
        lga: true,
      },
    });

    if (!officer) {
      throw new NotFoundException('SUBEB officer not found.');
    }

    if (officer.stateId !== actingUser.stateId) {
      throw new ForbiddenException('You can only upgrade officers within your state.');
    }

    if (officer.user.role !== UserRole.SUBEB_OFFICER) {
      throw new BadRequestException(
        'This officer has already been upgraded or does not have the SUBEB_OFFICER role.',
      );
    }

    // Update ONLY user.role (and ensure active). Preserve the SubebOfficer row so FK relations remain intact.
    const safeUpdatedUser = await this.prisma.user.update({
      where: { id: officer.userId },
      data: {
        role: targetRole,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        profilePicture: true,
        stateId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const roleLabel = this.getRoleLabel(targetRole);
    const upgradedByName =
      `${actingUser.firstName || ''} ${actingUser.lastName || ''}`.trim() || actingUser.email;

    let emailSent = false;
    try {
      await this.mailService.sendAdminUpgradeEmail(safeUpdatedUser.email, {
        firstName: safeUpdatedUser.firstName || officer.firstName,
        lastName: safeUpdatedUser.lastName || officer.lastName,
        email: safeUpdatedUser.email,
        newRoleLabel: roleLabel,
        upgradedByName,
        loginUrl: this.getLoginUrl(),
      });
      emailSent = true;
    } catch (emailError: any) {
      this.logger.warn(
        `Upgrade notification email failed for ${safeUpdatedUser.email}: ${emailError?.message || emailError}`,
      );
    }

    await this.auditLogService.createLog(
      actingUser.id,
      'UPGRADE_OFFICER_TO_ADMIN',
      {
        officerId: officer.id,
        targetUserId: officer.userId,
        email: officer.user.email,
        name: `${officer.user.firstName || officer.firstName} ${officer.user.lastName || officer.lastName}`.trim(),
        previousRole: UserRole.SUBEB_OFFICER,
        newRole: targetRole,
        upgradedByRole: actingUser.role,
        emailSent,
      },
      'Admin Management',
      officer.userId,
    );

    return ResponseHelper.success(`Officer upgraded to ${roleLabel} successfully`, {
      user: safeUpdatedUser,
      officerId: officer.id,
      previousRole: UserRole.SUBEB_OFFICER,
      newRole: targetRole,
      emailSent,
    });
  }
}

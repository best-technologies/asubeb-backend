import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AdminUsersService } from './admin-users.service';

describe('AdminUsersService', () => {
  let service: AdminUsersService;
  let prisma: any;
  let mailService: any;
  let auditLogService: any;

  const superAdminUser = {
    id: 'super-1',
    email: 'super@asubeb.gov.ng',
    firstName: 'Super',
    lastName: 'Admin',
    role: UserRole.SUPER_ADMIN,
    stateId: 'state-abia',
    isActive: true,
  };

  const subebAdminUser = {
    id: 'subeb-1',
    email: 'subeb@asubeb.gov.ng',
    firstName: 'Subeb',
    lastName: 'Admin',
    role: UserRole.SUBEB_ADMIN,
    stateId: 'state-abia',
    isActive: true,
  };

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      subebOfficer: {
        findFirst: jest.fn(),
        delete: jest.fn(),
      },
    };

    mailService = {
      sendAdminWelcomeEmail: jest.fn().mockResolvedValue(undefined),
      sendAdminUpgradeEmail: jest.fn().mockResolvedValue(undefined),
    };

    auditLogService = {
      createLog: jest.fn().mockResolvedValue(undefined),
    };

    service = new AdminUsersService(prisma, mailService, auditLogService);
  });

  it('allows SUPER_ADMIN to create another SUPER_ADMIN, hashes password, and returns tempPassword', async () => {
    prisma.user.findUnique.mockResolvedValue(superAdminUser);
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }: any) => ({
      id: 'new-super-1',
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const result = await service.createAdmin(
      {
        firstName: 'Ada',
        lastName: 'Okafor',
        email: 'Ada.Okafor@Asubeb.gov.ng ',
        role: UserRole.SUPER_ADMIN,
      },
      { id: superAdminUser.id },
    );

    expect(result.success).toBe(true);
    expect(result.statusCode).toBe(201);
    expect(result.data.tempPassword).toBeDefined();
    expect(result.data.tempPassword.length).toBeGreaterThanOrEqual(12);
    expect(result.data.emailSent).toBe(true);

    const createCall = prisma.user.create.mock.calls[0][0].data;
    expect(createCall.email).toBe('ada.okafor@asubeb.gov.ng');
    expect(createCall.role).toBe(UserRole.SUPER_ADMIN);
    expect(createCall.stateId).toBe('state-abia');
    expect(createCall.password).not.toBe(result.data.tempPassword);
    expect(await bcrypt.compare(result.data.tempPassword, createCall.password)).toBe(true);

    expect(mailService.sendAdminWelcomeEmail).toHaveBeenCalledTimes(1);
    expect(auditLogService.createLog).toHaveBeenCalledWith(
      superAdminUser.id,
      'CREATE_ADMIN',
      expect.not.objectContaining({ tempPassword: expect.anything() }),
      'Admin Management',
      'new-super-1',
    );
  });

  it('allows SUPER_ADMIN to create a SUBEB_ADMIN', async () => {
    prisma.user.findUnique.mockResolvedValue(superAdminUser);
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }: any) => ({
      id: 'new-subeb-1',
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const result = await service.createAdmin(
      {
        firstName: 'Chidi',
        lastName: 'Nwosu',
        email: 'chidi@asubeb.gov.ng',
        role: UserRole.SUBEB_ADMIN,
      },
      { id: superAdminUser.id },
    );

    expect(result.success).toBe(true);
    expect(result.data.user.role).toBe(UserRole.SUBEB_ADMIN);
  });

  it('allows SUBEB_ADMIN to create another SUBEB_ADMIN', async () => {
    prisma.user.findUnique.mockResolvedValue(subebAdminUser);
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }: any) => ({
      id: 'new-subeb-2',
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const result = await service.createAdmin(
      {
        firstName: 'Ngozi',
        lastName: 'Eze',
        email: 'ngozi@asubeb.gov.ng',
        role: UserRole.SUBEB_ADMIN,
      },
      { id: subebAdminUser.id },
    );

    expect(result.success).toBe(true);
    expect(result.data.user.role).toBe(UserRole.SUBEB_ADMIN);
    expect(result.data.emailSent).toBe(true);
  });

  it('forbids SUBEB_ADMIN from creating a SUPER_ADMIN', async () => {
    prisma.user.findUnique.mockResolvedValue(subebAdminUser);

    await expect(
      service.createAdmin(
        {
          firstName: 'Try',
          lastName: 'Escalate',
          email: 'escalate@asubeb.gov.ng',
          role: UserRole.SUPER_ADMIN,
        },
        { id: subebAdminUser.id },
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('throws ConflictException when creating an admin with a duplicate email', async () => {
    prisma.user.findUnique.mockResolvedValue(superAdminUser);
    prisma.user.findFirst.mockResolvedValue({ id: 'existing-user-id' });

    await expect(
      service.createAdmin(
        {
          firstName: 'Dup',
          lastName: 'User',
          email: 'dup@asubeb.gov.ng',
          role: UserRole.SUBEB_ADMIN,
        },
        { id: superAdminUser.id },
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('allows SUBEB_ADMIN to upgrade a SUBEB_OFFICER to SUBEB_ADMIN while preserving SubebOfficer row', async () => {
    prisma.user.findUnique.mockResolvedValue(subebAdminUser);
    prisma.subebOfficer.findFirst.mockResolvedValue({
      id: 'officer-1',
      userId: 'user-officer-1',
      stateId: 'state-abia',
      firstName: 'Bola',
      lastName: 'Ade',
      email: 'bola@asubeb.gov.ng',
      user: {
        id: 'user-officer-1',
        email: 'bola@asubeb.gov.ng',
        firstName: 'Bola',
        lastName: 'Ade',
        role: UserRole.SUBEB_OFFICER,
        isActive: true,
      },
      lga: { id: 'lga-1', name: 'Bende' },
    });
    prisma.user.update.mockResolvedValue({
      id: 'user-officer-1',
      email: 'bola@asubeb.gov.ng',
      username: 'bola@asubeb.gov.ng',
      firstName: 'Bola',
      lastName: 'Ade',
      role: UserRole.SUBEB_ADMIN,
      isActive: true,
      profilePicture: null,
      stateId: 'state-abia',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.upgradeOfficer(
      'officer-1',
      { targetRole: UserRole.SUBEB_ADMIN },
      { id: subebAdminUser.id },
    );

    expect(result.success).toBe(true);
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-officer-1' },
        data: { role: UserRole.SUBEB_ADMIN, isActive: true },
      }),
    );
    expect(prisma.subebOfficer.delete).not.toHaveBeenCalled();
    expect(mailService.sendAdminUpgradeEmail).toHaveBeenCalledTimes(1);
    expect(auditLogService.createLog).toHaveBeenCalledWith(
      subebAdminUser.id,
      'UPGRADE_OFFICER_TO_ADMIN',
      expect.objectContaining({
        officerId: 'officer-1',
        previousRole: UserRole.SUBEB_OFFICER,
        newRole: UserRole.SUBEB_ADMIN,
      }),
      'Admin Management',
      'user-officer-1',
    );
  });

  it('forbids SUBEB_ADMIN from upgrading a SUBEB_OFFICER to SUPER_ADMIN', async () => {
    prisma.user.findUnique.mockResolvedValue(subebAdminUser);

    await expect(
      service.upgradeOfficer(
        'officer-1',
        { targetRole: UserRole.SUPER_ADMIN },
        { id: subebAdminUser.id },
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('rejects upgrading an already-upgraded user or an officer in another state', async () => {
    prisma.user.findUnique.mockResolvedValue(superAdminUser);

    // Case 1: Already upgraded
    prisma.subebOfficer.findFirst.mockResolvedValueOnce({
      id: 'officer-2',
      userId: 'user-officer-2',
      stateId: 'state-abia',
      user: {
        id: 'user-officer-2',
        email: 'already@asubeb.gov.ng',
        role: UserRole.SUBEB_ADMIN,
      },
    });

    await expect(
      service.upgradeOfficer(
        'officer-2',
        { targetRole: UserRole.SUBEB_ADMIN },
        { id: superAdminUser.id },
      ),
    ).rejects.toThrow(BadRequestException);

    // Case 2: Different state
    prisma.subebOfficer.findFirst.mockResolvedValueOnce({
      id: 'officer-3',
      userId: 'user-officer-3',
      stateId: 'state-lagos',
      user: {
        id: 'user-officer-3',
        email: 'otherstate@asubeb.gov.ng',
        role: UserRole.SUBEB_OFFICER,
      },
    });

    await expect(
      service.upgradeOfficer(
        'officer-3',
        { targetRole: UserRole.SUBEB_ADMIN },
        { id: superAdminUser.id },
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});

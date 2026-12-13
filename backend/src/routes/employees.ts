import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  CardStatus,
  EmploymentStatus,
  EmploymentType,
  Prisma,
  Role,
} from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requireRoles } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { recordAuditLog } from '../utils/audit';
import { isAdminOrHr, sanitizeEmployeeForViewer } from '../utils/rbac';

const router = Router();

const createEmployeeSchema = z.object({
  employeeCode: z.string().min(3).max(30).optional(),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  email: z.string().email(),
  phone: z.string().max(30).optional().nullable(),
  designation: z.string().min(2).max(120),
  departmentId: z.string().min(1),
  managerId: z.string().optional().nullable(),
  employmentType: z.nativeEnum(EmploymentType).default(EmploymentType.FULL_TIME),
  status: z.nativeEnum(EmploymentStatus).default(EmploymentStatus.ACTIVE),
  joinDate: z.coerce.date(),
  dateOfBirth: z.coerce.date().optional().nullable(),
  bloodGroup: z.string().max(10).optional().nullable(),
  workLocation: z.string().max(120).default('Betul · Bhopal, MP'),
  officeAddress: z
    .string()
    .max(250)
    .default('10, 08, Sasundra, Amla, Betul, Bhopal - 460557, Madhya Pradesh'),
  emergencyContactName: z.string().max(100).optional().nullable(),
  emergencyContactPhone: z.string().max(30).optional().nullable(),
  avatarUrl: z.string().max(500000).optional().nullable(),
  salary: z.coerce.number().nonnegative().optional().nullable(),
  role: z.nativeEnum(Role).default(Role.EMPLOYEE),
  initialPassword: z.string().min(8).default('Nexus@2026'),
});

const updateEmployeeAdminSchema = createEmployeeSchema.partial().omit({
  initialPassword: true,
});

const selfUpdateSchema = z.object({
  phone: z.string().max(30).optional().nullable(),
  bloodGroup: z.string().max(10).optional().nullable(),
  emergencyContactName: z.string().max(100).optional().nullable(),
  emergencyContactPhone: z.string().max(30).optional().nullable(),
  avatarUrl: z.string().max(500000).optional().nullable(),
});

const updateRoleSchema = z.object({
  role: z.nativeEnum(Role),
  isActive: z.boolean().optional(),
});

async function generateNextEmployeeCode(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.employee.count();
  let seq = count + 1;
  while (true) {
    const candidate = `EMP-${year}-${String(seq).padStart(4, '0')}`;
    const exists = await prisma.employee.findUnique({ where: { employeeCode: candidate } });
    if (!exists) return candidate;
    seq += 1;
  }
}

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const departmentId =
      typeof req.query.departmentId === 'string' ? req.query.departmentId.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const scope = typeof req.query.scope === 'string' ? req.query.scope.trim() : '';

    const where: Prisma.EmployeeWhereInput = {};

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { employeeCode: { contains: search, mode: 'insensitive' } },
        { designation: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (departmentId) {
      where.departmentId = departmentId;
    }

    if (status && Object.values(EmploymentStatus).includes(status as EmploymentStatus)) {
      where.status = status as EmploymentStatus;
    }

    if (scope === 'team' && req.user!.role === Role.MANAGER && req.user!.employee) {
      where.AND = [
        {
          OR: [
            { managerId: req.user!.employee.id },
            { departmentId: req.user!.employee.departmentId },
          ],
        },
      ];
    }

    const employees = await prisma.employee.findMany({
      where,
      include: {
        department: { select: { id: true, name: true, code: true } },
        manager: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true },
        },
        user: { select: { id: true, role: true, isActive: true, lastLoginAt: true } },
        idCards: {
          where: { status: CardStatus.ACTIVE },
          orderBy: { issuedAt: 'desc' },
          take: 1,
          select: { id: true, cardNumber: true, status: true, expiresAt: true },
        },
      },
      orderBy: [{ employeeCode: 'asc' }],
    });

    const sanitized = employees.map((emp) => sanitizeEmployeeForViewer(req.user!, emp));

    res.json({ employees: sanitized });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    if (!req.user!.employee) {
      throw new AppError(404, 'Employee profile not linked to this account', 'NOT_FOUND');
    }

    const employee = await prisma.employee.findUnique({
      where: { id: req.user!.employee.id },
      include: {
        department: true,
        manager: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true, designation: true },
        },
        user: { select: { id: true, role: true, isActive: true, lastLoginAt: true } },
        idCards: { orderBy: { issuedAt: 'desc' } },
      },
    });

    res.json({ employee });
  })
);

router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const employee = await prisma.employee.findUnique({
      where: { id: String(req.params.id) },
      include: {
        department: true,
        manager: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true, designation: true },
        },
        subordinates: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true, designation: true },
        },
        user: { select: { id: true, role: true, isActive: true, lastLoginAt: true } },
        idCards: { orderBy: { issuedAt: 'desc' } },
      },
    });

    if (!employee) {
      throw new AppError(404, 'Employee not found', 'NOT_FOUND');
    }

    res.json({ employee: sanitizeEmployeeForViewer(req.user!, employee) });
  })
);

router.post(
  '/',
  authenticate,
  requireRoles(Role.ADMIN, Role.HR),
  asyncHandler(async (req, res) => {
    const data = createEmployeeSchema.parse(req.body);

    if (data.role === Role.ADMIN && req.user!.role !== Role.ADMIN) {
      throw new AppError(403, 'Only an Administrator can provision an ADMIN user', 'FORBIDDEN');
    }

    const normalizedEmail = data.email.trim().toLowerCase();
    const employeeCode = data.employeeCode?.trim().toUpperCase() || (await generateNextEmployeeCode());
    const passwordHash = await bcrypt.hash(data.initialPassword, 10);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          role: data.role,
          isActive: data.status !== EmploymentStatus.TERMINATED,
        },
      });

      const employee = await tx.employee.create({
        data: {
          employeeCode,
          userId: user.id,
          firstName: data.firstName.trim(),
          lastName: data.lastName.trim(),
          email: normalizedEmail,
          phone: data.phone ?? null,
          designation: data.designation.trim(),
          departmentId: data.departmentId,
          managerId: data.managerId || null,
          employmentType: data.employmentType,
          status: data.status,
          joinDate: data.joinDate,
          dateOfBirth: data.dateOfBirth ?? null,
          bloodGroup: data.bloodGroup ?? null,
          workLocation: data.workLocation,
          officeAddress: data.officeAddress,
          emergencyContactName: data.emergencyContactName ?? null,
          emergencyContactPhone: data.emergencyContactPhone ?? null,
          avatarUrl: data.avatarUrl ?? null,
          salary: data.salary != null ? new Prisma.Decimal(data.salary) : null,
        },
        include: {
          department: { select: { id: true, name: true, code: true } },
          user: { select: { id: true, role: true, isActive: true } },
        },
      });

      return employee;
    });

    await recordAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'EMPLOYEE_CREATED',
      resource: 'Employee',
      resourceId: created.id,
      metadata: { employeeCode: created.employeeCode, email: created.email, role: data.role },
      ipAddress: req.ip,
    });

    res.status(201).json({ employee: created });
  })
);

router.patch(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const target = await prisma.employee.findUnique({
      where: { id: String(req.params.id) },
      include: { user: true },
    });

    if (!target) {
      throw new AppError(404, 'Employee not found', 'NOT_FOUND');
    }

    const isSelf = req.user!.employee?.id === target.id;
    const elevated = isAdminOrHr(req.user!.role);

    if (!elevated && !isSelf) {
      throw new AppError(403, 'You do not have permission to edit this employee', 'FORBIDDEN');
    }

    if (!elevated && isSelf) {
      const safeData = selfUpdateSchema.parse(req.body);
      const updated = await prisma.employee.update({
        where: { id: target.id },
        data: safeData,
        include: {
          department: { select: { id: true, name: true, code: true } },
          user: { select: { id: true, role: true, isActive: true } },
        },
      });
      await recordAuditLog({
        actorId: req.user!.id,
        actorEmail: req.user!.email,
        action: 'EMPLOYEE_SELF_UPDATED',
        resource: 'Employee',
        resourceId: target.id,
        ipAddress: req.ip,
      });
      res.json({ employee: updated });
      return;
    }

    const data = updateEmployeeAdminSchema.parse(req.body);

    if (data.role === Role.ADMIN && req.user!.role !== Role.ADMIN) {
      throw new AppError(403, 'Only an Administrator can assign ADMIN role', 'FORBIDDEN');
    }

    if (target.user?.role === Role.ADMIN && req.user!.role !== Role.ADMIN && data.role) {
      throw new AppError(403, 'HR cannot modify an Administrator role', 'FORBIDDEN');
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (target.userId && (data.email || data.role || data.status)) {
        await tx.user.update({
          where: { id: target.userId },
          data: {
            ...(data.email ? { email: data.email.trim().toLowerCase() } : {}),
            ...(data.role ? { role: data.role } : {}),
            ...(data.status === EmploymentStatus.TERMINATED ? { isActive: false } : {}),
          },
        });
      }

      if (data.status === EmploymentStatus.TERMINATED || data.status === EmploymentStatus.SUSPENDED) {
        await tx.iDCard.updateMany({
          where: { employeeId: target.id, status: CardStatus.ACTIVE },
          data: {
            status: CardStatus.REVOKED,
            revokedAt: new Date(),
            revokeReason: `Employee status changed to ${data.status}`,
          },
        });
      }

      const { role: _ignoredRole, ...empFields } = data;
      return tx.employee.update({
        where: { id: target.id },
        data: {
          ...empFields,
          ...(empFields.email ? { email: empFields.email.trim().toLowerCase() } : {}),
          ...(empFields.salary !== undefined
            ? { salary: empFields.salary != null ? new Prisma.Decimal(empFields.salary) : null }
            : {}),
        },
        include: {
          department: { select: { id: true, name: true, code: true } },
          user: { select: { id: true, role: true, isActive: true } },
        },
      });
    });

    await recordAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'EMPLOYEE_UPDATED',
      resource: 'Employee',
      resourceId: target.id,
      metadata: { updatedFields: Object.keys(data) },
      ipAddress: req.ip,
    });

    res.json({ employee: updated });
  })
);

router.patch(
  '/:id/role',
  authenticate,
  requireRoles(Role.ADMIN),
  asyncHandler(async (req, res) => {
    const { role, isActive } = updateRoleSchema.parse(req.body);
    const employee = await prisma.employee.findUnique({
      where: { id: String(req.params.id) },
      include: { user: true },
    });

    if (!employee || !employee.userId) {
      throw new AppError(404, 'Employee or linked user account not found', 'NOT_FOUND');
    }

    const updatedUser = await prisma.user.update({
      where: { id: employee.userId },
      data: {
        role,
        ...(typeof isActive === 'boolean' ? { isActive } : {}),
      },
      select: { id: true, email: true, role: true, isActive: true },
    });

    await recordAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'USER_ROLE_UPDATED',
      resource: 'User',
      resourceId: updatedUser.id,
      metadata: { role, isActive },
      ipAddress: req.ip,
    });

    res.json({ user: updatedUser });
  })
);

router.delete(
  '/:id',
  authenticate,
  requireRoles(Role.ADMIN),
  asyncHandler(async (req, res) => {
    const target = await prisma.employee.findUnique({ where: { id: String(req.params.id) } });
    if (!target) {
      throw new AppError(404, 'Employee not found', 'NOT_FOUND');
    }

    if (req.user!.employee?.id === target.id) {
      throw new AppError(400, 'You cannot delete or terminate your own account', 'SELF_ACTION_DENIED');
    }

    const hardDelete = req.query.hard === 'true';

    if (hardDelete) {
      await prisma.$transaction(async (tx) => {
        await tx.employee.delete({ where: { id: target.id } });
        if (target.userId) {
          await tx.user.delete({ where: { id: target.userId } });
        }
      });
    } else {
      await prisma.$transaction(async (tx) => {
        await tx.employee.update({
          where: { id: target.id },
          data: { status: EmploymentStatus.TERMINATED },
        });
        if (target.userId) {
          await tx.user.update({
            where: { id: target.userId },
            data: { isActive: false },
          });
        }
        await tx.iDCard.updateMany({
          where: { employeeId: target.id, status: CardStatus.ACTIVE },
          data: {
            status: CardStatus.REVOKED,
            revokedAt: new Date(),
            revokeReason: 'Employee terminated',
          },
        });
      });
    }

    await recordAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: hardDelete ? 'EMPLOYEE_HARD_DELETED' : 'EMPLOYEE_TERMINATED',
      resource: 'Employee',
      resourceId: target.id,
      metadata: { employeeCode: target.employeeCode },
      ipAddress: req.ip,
    });

    res.json({
      message: hardDelete ? 'Employee permanently deleted' : 'Employee offboarded and ID cards revoked',
    });
  })
);

export default router;

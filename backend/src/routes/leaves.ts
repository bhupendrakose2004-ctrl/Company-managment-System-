import { Router } from 'express';
import { LeaveStatus, LeaveType, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requireRoles } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { recordAuditLog } from '../utils/audit';
import { isAdminOrHr } from '../utils/rbac';

const router = Router();

const createLeaveSchema = z.object({
  type: z.nativeEnum(LeaveType),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  reason: z.string().min(4).max(500),
});

const reviewLeaveSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  reviewerNote: z.string().max(400).optional(),
});

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const viewer = req.user!;
    let where = {};

    if (viewer.role === Role.EMPLOYEE) {
      if (!viewer.employee) {
        res.json({ leaves: [] });
        return;
      }
      where = { employeeId: viewer.employee.id };
    } else if (viewer.role === Role.MANAGER && viewer.employee) {
      where = {
        employee: {
          OR: [
            { id: viewer.employee.id },
            { managerId: viewer.employee.id },
            { departmentId: viewer.employee.departmentId },
          ],
        },
      };
    }

    const leaves = await prisma.leaveRequest.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            designation: true,
            department: { select: { name: true, code: true } },
          },
        },
        reviewer: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ leaves });
  })
);

router.post(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    if (!req.user!.employee) {
      throw new AppError(400, 'No employee profile linked to this account', 'NO_EMPLOYEE_PROFILE');
    }

    const data = createLeaveSchema.parse(req.body);
    if (data.endDate < data.startDate) {
      throw new AppError(400, 'End date must be on or after start date', 'INVALID_DATE_RANGE');
    }

    const msPerDay = 1000 * 60 * 60 * 24;
    const totalDays = Math.floor((data.endDate.getTime() - data.startDate.getTime()) / msPerDay) + 1;

    const leave = await prisma.leaveRequest.create({
      data: {
        employeeId: req.user!.employee.id,
        type: data.type,
        startDate: data.startDate,
        endDate: data.endDate,
        totalDays,
        reason: data.reason.trim(),
        status: LeaveStatus.PENDING,
      },
      include: {
        employee: {
          select: { id: true, employeeCode: true, firstName: true, lastName: true },
        },
      },
    });

    await recordAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'LEAVE_REQUESTED',
      resource: 'LeaveRequest',
      resourceId: leave.id,
      metadata: { type: data.type, totalDays },
      ipAddress: req.ip,
    });

    res.status(201).json({ leave });
  })
);

router.patch(
  '/:id/review',
  authenticate,
  requireRoles(Role.ADMIN, Role.HR, Role.MANAGER),
  asyncHandler(async (req, res) => {
    const { decision, reviewerNote } = reviewLeaveSchema.parse(req.body);

    const leave = await prisma.leaveRequest.findUnique({
      where: { id: String(req.params.id) },
      include: { employee: true },
    });

    if (!leave) {
      throw new AppError(404, 'Leave request not found', 'NOT_FOUND');
    }

    if (leave.status !== LeaveStatus.PENDING) {
      throw new AppError(400, 'Only pending leave requests can be reviewed', 'INVALID_STATE');
    }

    if (req.user!.employee?.id === leave.employeeId && req.user!.role !== Role.ADMIN) {
      throw new AppError(403, 'You cannot approve or reject your own leave request', 'SELF_APPROVAL_DENIED');
    }

    if (req.user!.role === Role.MANAGER && req.user!.employee && !isAdminOrHr(req.user!.role)) {
      const isTeamMember =
        leave.employee.managerId === req.user!.employee.id ||
        leave.employee.departmentId === req.user!.employee.departmentId;
      if (!isTeamMember) {
        throw new AppError(403, 'Managers can only review leaves for their team or department', 'FORBIDDEN');
      }
    }

    const updated = await prisma.leaveRequest.update({
      where: { id: leave.id },
      data: {
        status: decision === 'APPROVED' ? LeaveStatus.APPROVED : LeaveStatus.REJECTED,
        reviewerId: req.user!.employee?.id ?? null,
        reviewerNote: reviewerNote?.trim() ?? null,
        reviewedAt: new Date(),
      },
      include: {
        employee: {
          select: { id: true, employeeCode: true, firstName: true, lastName: true },
        },
        reviewer: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true },
        },
      },
    });

    await recordAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: `LEAVE_${decision}`,
      resource: 'LeaveRequest',
      resourceId: leave.id,
      ipAddress: req.ip,
    });

    res.json({ leave: updated });
  })
);

router.patch(
  '/:id/cancel',
  authenticate,
  asyncHandler(async (req, res) => {
    const leave = await prisma.leaveRequest.findUnique({ where: { id: String(req.params.id) } });
    if (!leave) {
      throw new AppError(404, 'Leave request not found', 'NOT_FOUND');
    }
    if (leave.employeeId !== req.user!.employee?.id && !isAdminOrHr(req.user!.role)) {
      throw new AppError(403, 'Cannot cancel another employee leave request', 'FORBIDDEN');
    }
    if (leave.status !== LeaveStatus.PENDING) {
      throw new AppError(400, 'Only pending leave requests can be cancelled', 'INVALID_STATE');
    }

    const updated = await prisma.leaveRequest.update({
      where: { id: leave.id },
      data: { status: LeaveStatus.CANCELLED },
    });

    res.json({ leave: updated });
  })
);

export default router;

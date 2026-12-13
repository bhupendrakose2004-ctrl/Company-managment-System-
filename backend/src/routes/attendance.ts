import { Router } from 'express';
import { AttendanceStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';

const router = Router();

const checkInSchema = z.object({
  workMode: z.enum(['ONSITE', 'REMOTE', 'HYBRID']).default('ONSITE'),
  notes: z.string().max(300).optional(),
});

function getUtcTodayDate(): Date {
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  return now;
}

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const viewer = req.user!;
    let where = {};

    if (viewer.role === Role.EMPLOYEE && viewer.employee) {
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

    const records = await prisma.attendanceRecord.findMany({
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
      },
      orderBy: [{ date: 'desc' }, { checkIn: 'desc' }],
      take: 100,
    });

    res.json({ records });
  })
);

router.post(
  '/check-in',
  authenticate,
  asyncHandler(async (req, res) => {
    if (!req.user!.employee) {
      throw new AppError(400, 'Employee profile required to check in', 'NO_EMPLOYEE_PROFILE');
    }

    const { workMode, notes } = checkInSchema.parse(req.body ?? {});
    const today = getUtcTodayDate();

    const existing = await prisma.attendanceRecord.findUnique({
      where: {
        employeeId_date: {
          employeeId: req.user!.employee.id,
          date: today,
        },
      },
    });

    if (existing?.checkIn) {
      throw new AppError(409, 'Already checked in for today', 'ALREADY_CHECKED_IN');
    }

    const record = await prisma.attendanceRecord.upsert({
      where: {
        employeeId_date: {
          employeeId: req.user!.employee.id,
          date: today,
        },
      },
      update: {
        checkIn: new Date(),
        workMode,
        status: workMode === 'REMOTE' ? AttendanceStatus.REMOTE : AttendanceStatus.PRESENT,
        notes: notes ?? null,
      },
      create: {
        employeeId: req.user!.employee.id,
        date: today,
        checkIn: new Date(),
        workMode,
        status: workMode === 'REMOTE' ? AttendanceStatus.REMOTE : AttendanceStatus.PRESENT,
        notes: notes ?? null,
      },
    });

    res.status(201).json({ record });
  })
);

router.post(
  '/check-out',
  authenticate,
  asyncHandler(async (req, res) => {
    if (!req.user!.employee) {
      throw new AppError(400, 'Employee profile required to check out', 'NO_EMPLOYEE_PROFILE');
    }

    const today = getUtcTodayDate();
    const existing = await prisma.attendanceRecord.findUnique({
      where: {
        employeeId_date: {
          employeeId: req.user!.employee.id,
          date: today,
        },
      },
    });

    if (!existing || !existing.checkIn) {
      throw new AppError(400, 'You must check in before checking out', 'NOT_CHECKED_IN');
    }

    if (existing.checkOut) {
      throw new AppError(409, 'Already checked out for today', 'ALREADY_CHECKED_OUT');
    }

    const record = await prisma.attendanceRecord.update({
      where: { id: existing.id },
      data: { checkOut: new Date() },
    });

    res.json({ record });
  })
);

export default router;

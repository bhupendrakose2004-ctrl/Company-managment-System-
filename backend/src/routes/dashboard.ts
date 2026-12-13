import { Router } from 'express';
import { CardStatus, EmploymentStatus, LeaveStatus, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.get(
  '/stats',
  authenticate,
  asyncHandler(async (req, res) => {
    const viewer = req.user!;
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const [
      totalEmployees,
      activeEmployees,
      departmentCount,
      activeIdCards,
      pendingLeavesTotal,
      todayAttendanceCount,
      departmentsBreakdown,
    ] = await Promise.all([
      prisma.employee.count(),
      prisma.employee.count({ where: { status: EmploymentStatus.ACTIVE } }),
      prisma.department.count(),
      prisma.iDCard.count({ where: { status: CardStatus.ACTIVE, expiresAt: { gt: new Date() } } }),
      prisma.leaveRequest.count({ where: { status: LeaveStatus.PENDING } }),
      prisma.attendanceRecord.count({ where: { date: today } }),
      prisma.department.findMany({
        select: {
          id: true,
          name: true,
          code: true,
          _count: { select: { employees: true } },
        },
        orderBy: { name: 'asc' },
      }),
    ]);

    let scopedPendingLeaves = pendingLeavesTotal;
    if (viewer.role === Role.MANAGER && viewer.employee) {
      scopedPendingLeaves = await prisma.leaveRequest.count({
        where: {
          status: LeaveStatus.PENDING,
          employee: {
            OR: [
              { managerId: viewer.employee.id },
              { departmentId: viewer.employee.departmentId },
            ],
          },
        },
      });
    } else if (viewer.role === Role.EMPLOYEE && viewer.employee) {
      scopedPendingLeaves = await prisma.leaveRequest.count({
        where: {
          status: LeaveStatus.PENDING,
          employeeId: viewer.employee.id,
        },
      });
    }

    const recentAudits =
      viewer.role === Role.ADMIN || viewer.role === Role.HR
        ? await prisma.auditLog.findMany({
            orderBy: { createdAt: 'desc' },
            take: 8,
          })
        : [];

    const myTodayAttendance = viewer.employee
      ? await prisma.attendanceRecord.findUnique({
          where: {
            employeeId_date: {
              employeeId: viewer.employee.id,
              date: today,
            },
          },
        })
      : null;

    res.json({
      summary: {
        totalEmployees,
        activeEmployees,
        departmentCount,
        activeIdCards,
        pendingLeaves: scopedPendingLeaves,
        todayAttendanceCount,
      },
      departmentsBreakdown: departmentsBreakdown.map((d) => ({
        id: d.id,
        name: d.name,
        code: d.code,
        employeeCount: d._count.employees,
      })),
      myTodayAttendance,
      recentAudits,
    });
  })
);

export default router;

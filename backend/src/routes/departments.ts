import { Router } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requireRoles } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { recordAuditLog } from '../utils/audit';

const router = Router();

const departmentSchema = z.object({
  name: z.string().min(2).max(100),
  code: z
    .string()
    .min(2)
    .max(12)
    .transform((v) => v.trim().toUpperCase()),
  description: z.string().max(500).optional().nullable(),
  location: z.string().max(150).optional().nullable(),
  headId: z.string().optional().nullable(),
});

router.get(
  '/',
  authenticate,
  asyncHandler(async (_req, res) => {
    const departments = await prisma.department.findMany({
      include: {
        _count: { select: { employees: true } },
      },
      orderBy: { name: 'asc' },
    });

    res.json({
      departments: departments.map((d) => ({
        ...d,
        employeeCount: d._count.employees,
      })),
    });
  })
);

router.post(
  '/',
  authenticate,
  requireRoles(Role.ADMIN, Role.HR),
  asyncHandler(async (req, res) => {
    const data = departmentSchema.parse(req.body);

    const department = await prisma.department.create({
      data: {
        name: data.name.trim(),
        code: data.code,
        description: data.description ?? null,
        location: data.location ?? null,
        headId: data.headId ?? null,
      },
    });

    await recordAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'DEPARTMENT_CREATED',
      resource: 'Department',
      resourceId: department.id,
      metadata: { name: department.name, code: department.code },
      ipAddress: req.ip,
    });

    res.status(201).json({ department });
  })
);

router.patch(
  '/:id',
  authenticate,
  requireRoles(Role.ADMIN, Role.HR),
  asyncHandler(async (req, res) => {
    const data = departmentSchema.partial().parse(req.body);

    const id = String(req.params.id);
    const department = await prisma.department.update({
      where: { id },
      data,
    });

    await recordAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'DEPARTMENT_UPDATED',
      resource: 'Department',
      resourceId: department.id,
      metadata: data,
      ipAddress: req.ip,
    });

    res.json({ department });
  })
);

router.delete(
  '/:id',
  authenticate,
  requireRoles(Role.ADMIN),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const count = await prisma.employee.count({
      where: { departmentId: id },
    });

    if (count > 0) {
      throw new AppError(
        409,
        'Cannot delete a department that still has assigned employees',
        'DEPARTMENT_IN_USE'
      );
    }

    const deleted = await prisma.department.delete({
      where: { id },
    });

    await recordAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'DEPARTMENT_DELETED',
      resource: 'Department',
      resourceId: deleted.id,
      metadata: { name: deleted.name, code: deleted.code },
      ipAddress: req.ip,
    });

    res.json({ message: 'Department deleted' });
  })
);

export default router;

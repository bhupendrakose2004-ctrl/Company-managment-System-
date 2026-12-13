import { Router } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, requireRoles } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.get(
  '/',
  authenticate,
  requireRoles(Role.ADMIN, Role.HR),
  asyncHandler(async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    res.json({ logs });
  })
);

export default router;

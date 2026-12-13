import { Router } from 'express';
import { CardStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requireRoles } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { recordAuditLog } from '../utils/audit';
import {
  buildCardQrToken,
  buildVerificationUrl,
  generateQrNonce,
  hashQrToken,
} from '../utils/qrCrypto';
import { canViewFullEmployee } from '../utils/rbac';
import { generateIdCardPdfBuffer } from '../services/idCardPdf';

const router = Router();

const issueCardSchema = z.object({
  employeeId: z.string().min(1),
  accessZone: z.string().min(2).max(100).default('ALL CORPORATE ZONES'),
  validityYears: z.coerce.number().int().min(1).max(5).default(2),
});

const revokeCardSchema = z.object({
  reason: z.string().min(3).max(250).default('Revoked by administrator'),
});

async function generateNextCardNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.iDCard.count();
  let seq = count + 1;
  while (true) {
    const candidate = `JKT-ID-${year}-${String(seq).padStart(4, '0')}`;
    const exists = await prisma.iDCard.findUnique({ where: { cardNumber: candidate } });
    if (!exists) return candidate;
    seq += 1;
  }
}

function attachQrMetadata<
  T extends {
    cardNumber: string;
    qrNonce: string;
    issuedAt: Date;
    expiresAt: Date;
    status: CardStatus;
  },
>(card: T, employeeCode: string) {
  const qrToken = buildCardQrToken({
    cardNumber: card.cardNumber,
    employeeCode,
    qrNonce: card.qrNonce,
    issuedAt: card.issuedAt,
    expiresAt: card.expiresAt,
  });
  return {
    ...card,
    qrToken,
    verificationUrl: buildVerificationUrl(qrToken),
  };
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

    const cards = await prisma.iDCard.findMany({
      where,
      include: {
        employee: {
          include: {
            department: { select: { id: true, name: true, code: true } },
          },
        },
      },
      orderBy: { issuedAt: 'desc' },
    });

    res.json({
      cards: cards.map((card) => attachQrMetadata(card, card.employee.employeeCode)),
    });
  })
);

router.get(
  '/employee/:employeeId',
  authenticate,
  asyncHandler(async (req, res) => {
    const employee = await prisma.employee.findUnique({
      where: { id: String(req.params.employeeId) },
      include: {
        department: true,
        idCards: { orderBy: { issuedAt: 'desc' } },
      },
    });

    if (!employee) {
      throw new AppError(404, 'Employee not found', 'NOT_FOUND');
    }

    if (!canViewFullEmployee(req.user!, employee)) {
      throw new AppError(403, 'Not authorized to access this employee ID card', 'FORBIDDEN');
    }

    res.json({
      employee: {
        id: employee.id,
        employeeCode: employee.employeeCode,
        firstName: employee.firstName,
        lastName: employee.lastName,
        designation: employee.designation,
        department: employee.department,
        employmentType: employee.employmentType,
        status: employee.status,
        joinDate: employee.joinDate,
        bloodGroup: employee.bloodGroup,
        workLocation: employee.workLocation,
        officeAddress: employee.officeAddress,
        emergencyContactName: employee.emergencyContactName,
        emergencyContactPhone: employee.emergencyContactPhone,
        avatarUrl: employee.avatarUrl,
      },
      cards: employee.idCards.map((c) => attachQrMetadata(c, employee.employeeCode)),
    });
  })
);

router.post(
  '/issue',
  authenticate,
  requireRoles(Role.ADMIN, Role.HR),
  asyncHandler(async (req, res) => {
    const { employeeId, accessZone, validityYears } = issueCardSchema.parse(req.body);

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: { department: true },
    });

    if (!employee) {
      throw new AppError(404, 'Employee not found', 'NOT_FOUND');
    }

    if (employee.status === 'TERMINATED') {
      throw new AppError(400, 'Cannot issue an ID card to a terminated employee', 'EMPLOYEE_TERMINATED');
    }

    const issuedAt = new Date();
    // Truncate milliseconds so DB DateTime & JWT/QR epoch seconds match deterministically
    issuedAt.setMilliseconds(0);
    const expiresAt = new Date(issuedAt);
    expiresAt.setFullYear(expiresAt.getFullYear() + validityYears);

    const cardNumber = await generateNextCardNumber();
    const qrNonce = generateQrNonce();
    const qrToken = buildCardQrToken({
      cardNumber,
      employeeCode: employee.employeeCode,
      qrNonce,
      issuedAt,
      expiresAt,
    });
    const qrTokenHash = hashQrToken(qrToken);

    const card = await prisma.$transaction(async (tx) => {
      await tx.iDCard.updateMany({
        where: { employeeId: employee.id, status: CardStatus.ACTIVE },
        data: {
          status: CardStatus.REVOKED,
          revokedAt: new Date(),
          revokeReason: 'Superseded by re-issued corporate ID card',
        },
      });

      return tx.iDCard.create({
        data: {
          cardNumber,
          employeeId: employee.id,
          qrNonce,
          qrTokenHash,
          status: CardStatus.ACTIVE,
          accessZone,
          issuedAt,
          expiresAt,
          issuedById: req.user!.employee?.id ?? null,
        },
      });
    });

    await recordAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'ID_CARD_ISSUED',
      resource: 'IDCard',
      resourceId: card.id,
      metadata: { employeeCode: employee.employeeCode, cardNumber },
      ipAddress: req.ip,
    });

    res.status(201).json({
      card: {
        ...card,
        qrToken,
        verificationUrl: buildVerificationUrl(qrToken),
      },
    });
  })
);

router.patch(
  '/:id/revoke',
  authenticate,
  requireRoles(Role.ADMIN, Role.HR),
  asyncHandler(async (req, res) => {
    const { reason } = revokeCardSchema.parse(req.body ?? {});
    const existing = await prisma.iDCard.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) {
      throw new AppError(404, 'ID card not found', 'NOT_FOUND');
    }

    if (existing.status === CardStatus.REVOKED) {
      throw new AppError(400, 'ID card is already revoked', 'ALREADY_REVOKED');
    }

    const updated = await prisma.iDCard.update({
      where: { id: existing.id },
      data: {
        status: CardStatus.REVOKED,
        revokedAt: new Date(),
        revokeReason: reason,
      },
    });

    await recordAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'ID_CARD_REVOKED',
      resource: 'IDCard',
      resourceId: existing.id,
      metadata: { cardNumber: existing.cardNumber, reason },
      ipAddress: req.ip,
    });

    res.json({ card: updated });
  })
);

router.get(
  '/:employeeId/pdf',
  authenticate,
  asyncHandler(async (req, res) => {
    const employee = await prisma.employee.findUnique({
      where: { id: String(req.params.employeeId) },
      include: {
        department: true,
        idCards: {
          orderBy: { issuedAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!employee) {
      throw new AppError(404, 'Employee not found', 'NOT_FOUND');
    }

    if (!canViewFullEmployee(req.user!, employee)) {
      throw new AppError(403, 'Not authorized to download this employee ID card PDF', 'FORBIDDEN');
    }

    const activeCard =
      (await prisma.iDCard.findFirst({
        where: { employeeId: employee.id, status: CardStatus.ACTIVE },
        orderBy: { issuedAt: 'desc' },
      })) ?? employee.idCards[0];

    if (!activeCard) {
      throw new AppError(404, 'No ID card has been issued for this employee yet', 'NO_ID_CARD');
    }

    const qrToken = buildCardQrToken({
      cardNumber: activeCard.cardNumber,
      employeeCode: employee.employeeCode,
      qrNonce: activeCard.qrNonce,
      issuedAt: activeCard.issuedAt,
      expiresAt: activeCard.expiresAt,
    });

    const layout = req.query.layout === 'cr80' ? 'cr80' : 'sheet';

    const pdfBuffer = await generateIdCardPdfBuffer(
      {
        cardNumber: activeCard.cardNumber,
        status: activeCard.status,
        accessZone: activeCard.accessZone,
        issuedAt: activeCard.issuedAt,
        expiresAt: activeCard.expiresAt,
        verificationUrl: buildVerificationUrl(qrToken),
        employee: {
          employeeCode: employee.employeeCode,
          firstName: employee.firstName,
          lastName: employee.lastName,
          designation: employee.designation,
          departmentName: employee.department.name,
          departmentCode: employee.department.code,
          employmentType: employee.employmentType,
          bloodGroup: employee.bloodGroup,
          workLocation: employee.workLocation,
          officeAddress: employee.officeAddress,
          emergencyContactName: employee.emergencyContactName,
          emergencyContactPhone: employee.emergencyContactPhone,
          joinDate: employee.joinDate,
          avatarUrl: employee.avatarUrl,
        },
      },
      layout
    );

    await recordAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'ID_CARD_PDF_EXPORTED',
      resource: 'IDCard',
      resourceId: activeCard.id,
      metadata: { layout, cardNumber: activeCard.cardNumber },
      ipAddress: req.ip,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${employee.employeeCode}-${activeCard.cardNumber}-${layout}.pdf"`
    );
    res.send(pdfBuffer);
  })
);

export default router;

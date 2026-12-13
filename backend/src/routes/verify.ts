import { Router } from 'express';
import { CardStatus, EmploymentStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { recordAuditLog } from '../utils/audit';
import { getCompanyDetails } from '../utils/company';
import { hashQrToken, verifySignedQrToken } from '../utils/qrCrypto';

const router = Router();

router.get(
  '/:token',
  asyncHandler(async (req, res) => {
    const rawToken = decodeURIComponent(String(req.params.token || '')).trim();
    const signatureCheck = verifySignedQrToken(rawToken);

    if (!signatureCheck.valid) {
      await recordAuditLog({
        action: 'QR_VERIFICATION_INVALID_SIGNATURE',
        resource: 'IDCard',
        metadata: { reason: signatureCheck.reason },
        ipAddress: req.ip,
      });

      res.status(400).json({
        verified: false,
        status: 'INVALID',
        reason: signatureCheck.reason,
        checkedAt: new Date().toISOString(),
      });
      return;
    }

    const tokenHash = hashQrToken(rawToken);
    const card = await prisma.iDCard.findUnique({
      where: { qrTokenHash: tokenHash },
      include: {
        employee: {
          include: {
            department: { select: { name: true, code: true } },
          },
        },
      },
    });

    if (!card) {
      await recordAuditLog({
        action: 'QR_VERIFICATION_UNKNOWN_CARD',
        resource: 'IDCard',
        metadata: {
          cardNumber: signatureCheck.payload.cn,
          employeeCode: signatureCheck.payload.ec,
        },
        ipAddress: req.ip,
      });

      res.status(404).json({
        verified: false,
        status: 'INVALID',
        reason: 'Credential does not match any active issued card in the corporate registry',
        checkedAt: new Date().toISOString(),
      });
      return;
    }

    const now = new Date();
    let verificationStatus: 'VERIFIED' | 'REVOKED' | 'EXPIRED' | 'TERMINATED' = 'VERIFIED';
    let reason = 'Cryptographic signature and corporate registry status confirmed.';

    if (card.status === CardStatus.REVOKED) {
      verificationStatus = 'REVOKED';
      reason = card.revokeReason || 'This ID card has been revoked by HR/Security.';
    } else if (card.status === CardStatus.EXPIRED || card.expiresAt <= now) {
      verificationStatus = 'EXPIRED';
      reason = 'This ID card has passed its validity expiration date.';
    } else if (
      card.employee.status === EmploymentStatus.TERMINATED ||
      card.employee.status === EmploymentStatus.SUSPENDED
    ) {
      verificationStatus = 'TERMINATED';
      reason = `Employee status is currently ${card.employee.status}. Access is suspended.`;
    }

    await recordAuditLog({
      action:
        verificationStatus === 'VERIFIED'
          ? 'QR_VERIFICATION_PASSED'
          : `QR_VERIFICATION_${verificationStatus}`,
      resource: 'IDCard',
      resourceId: card.id,
      metadata: {
        cardNumber: card.cardNumber,
        employeeCode: card.employee.employeeCode,
      },
      ipAddress: req.ip,
    });

    res.json({
      verified: verificationStatus === 'VERIFIED',
      status: verificationStatus,
      reason,
      checkedAt: now.toISOString(),
      company: getCompanyDetails(),
      credential: {
        cardNumber: card.cardNumber,
        accessZone: card.accessZone,
        issuedAt: card.issuedAt,
        expiresAt: card.expiresAt,
        employee: {
          employeeCode: card.employee.employeeCode,
          fullName: `${card.employee.firstName} ${card.employee.lastName}`,
          designation: card.employee.designation,
          department: card.employee.department.name,
          departmentCode: card.employee.department.code,
          workLocation: card.employee.workLocation,
          employmentStatus: card.employee.status,
          avatarUrl: card.employee.avatarUrl,
        },
      },
    });
  })
);

export default router;

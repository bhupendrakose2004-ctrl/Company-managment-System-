import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { env } from '../config/env';

export interface IdCardPdfData {
  cardNumber: string;
  status: string;
  accessZone: string;
  issuedAt: Date;
  expiresAt: Date;
  verificationUrl: string;
  employee: {
    employeeCode: string;
    firstName: string;
    lastName: string;
    designation: string;
    departmentName: string;
    departmentCode: string;
    employmentType: string;
    bloodGroup: string | null;
    workLocation: string;
    officeAddress: string;
    emergencyContactName: string | null;
    emergencyContactPhone: string | null;
    joinDate: Date;
    avatarUrl: string | null;
  };
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function tryDecodeDataUrlImage(dataUrl: string | null): Buffer | null {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/i);
  if (!match) return null;
  try {
    return Buffer.from(match[2], 'base64');
  } catch {
    return null;
  }
}

function drawFrontCard(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  data: IdCardPdfData,
  avatarBuffer: Buffer | null
) {
  const scale = w / 242.65;
  const s = (v: number) => v * scale;

  doc.save();
  doc.roundedRect(x, y, w, h, s(8)).clip();

  // Base crisp white card
  doc.rect(x, y, w, h).fill('#FFFFFF');

  // Deep Navy Corporate Header
  doc.rect(x, y, w, s(42)).fill('#0F172A');
  // Indigo accent strip
  doc.rect(x, y + s(40), w, s(3)).fill('#4F46E5');

  // Decorative subtle diagonal accent in header
  doc
    .moveTo(x + w - s(65), y)
    .lineTo(x + w, y)
    .lineTo(x + w, y + s(40))
    .lineTo(x + w - s(85), y + s(40))
    .closePath()
    .fill('#1E293B');

  // Corporate geometric logo mark
  doc.roundedRect(x + s(12), y + s(10), s(20), s(20), s(4)).fill('#4F46E5');
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(s(8.5))
    .text('JK', x + s(12), y + s(16), { width: s(20), align: 'center' });

  // Company Title
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(s(7.1))
    .text(env.COMPANY_NAME.toUpperCase(), x + s(38), y + s(9), {
      width: s(144),
      lineGap: s(1),
    });
  doc
    .fillColor('#94A3B8')
    .font('Helvetica')
    .fontSize(s(5.5))
    .text('CORPORATE IDENTITY CREDENTIAL', x + s(38), y + s(28.5));

  // Status badge top-right
  const isActive = data.status === 'ACTIVE';
  doc
    .roundedRect(x + w - s(54), y + s(13), s(42), s(14), s(7))
    .fill(isActive ? '#065F46' : '#991B1B');
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(s(6))
    .text(data.status, x + w - s(54), y + s(17.5), { width: s(42), align: 'center' });

  // Avatar Box
  const avatarX = x + s(14);
  const avatarY = y + s(54);
  const avatarSize = s(56);

  doc.roundedRect(avatarX, avatarY, avatarSize, avatarSize, s(8)).fill('#E2E8F0');
  if (avatarBuffer) {
    doc.save();
    doc.roundedRect(avatarX, avatarY, avatarSize, avatarSize, s(8)).clip();
    doc.image(avatarBuffer, avatarX, avatarY, {
      fit: [avatarSize, avatarSize],
      align: 'center',
      valign: 'center',
    });
    doc.restore();
  } else {
    doc.roundedRect(avatarX, avatarY, avatarSize, avatarSize, s(8)).fill('#EEF2FF');
    doc
      .roundedRect(avatarX, avatarY, avatarSize, avatarSize, s(8))
      .lineWidth(s(1))
      .stroke('#C7D2FE');
    doc
      .fillColor('#3730A3')
      .font('Helvetica-Bold')
      .fontSize(s(18))
      .text(
        getInitials(data.employee.firstName, data.employee.lastName),
        avatarX,
        avatarY + s(20),
        { width: avatarSize, align: 'center' }
      );
  }

  // Employee Name & Role
  const infoX = x + s(80);
  const infoW = w - s(92);
  const fullName = `${data.employee.firstName} ${data.employee.lastName}`;

  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(s(11.5))
    .text(fullName, infoX, y + s(54), { width: infoW, ellipsis: true });

  doc
    .fillColor('#4F46E5')
    .font('Helvetica-Bold')
    .fontSize(s(7.5))
    .text(data.employee.designation, infoX, y + s(69), { width: infoW, ellipsis: true });

  // Department Pill
  doc.roundedRect(infoX, y + s(82), s(88), s(13), s(3)).fill('#F1F5F9');
  doc
    .fillColor('#334155')
    .font('Helvetica-Bold')
    .fontSize(s(6))
    .text(`${data.employee.departmentCode} · ${data.employee.departmentName}`.toUpperCase(), infoX + s(4), y + s(86), {
      width: s(80),
      ellipsis: true,
    });

  // Key metadata grid
  const metaY = y + s(101);
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(s(5.5))
    .text('EMPLOYEE ID', infoX, metaY)
    .text('JOINED', infoX + s(78), metaY);

  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(s(7.2))
    .text(data.employee.employeeCode, infoX, metaY + s(8))
    .text(formatDate(data.employee.joinDate), infoX + s(78), metaY + s(8));

  // Bottom metadata bar
  doc.rect(x, y + h - s(24), w, s(24)).fill('#F8FAFC');
  doc
    .moveTo(x, y + h - s(24))
    .lineTo(x + w, y + h - s(24))
    .lineWidth(s(0.6))
    .stroke('#E2E8F0');

  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(s(5.5))
    .text('LOCATION', x + s(14), y + h - s(19))
    .text('BLOOD GROUP', x + s(122), y + h - s(19))
    .text('TYPE', x + s(182), y + h - s(19));

  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(s(6.5))
    .text(data.employee.workLocation, x + s(14), y + h - s(11), { width: s(102), ellipsis: true })
    .text(data.employee.bloodGroup || 'N/A', x + s(122), y + h - s(11))
    .text(data.employee.employmentType.replace('_', ' '), x + s(182), y + h - s(11));

  doc.restore();

  // Outer crisp card border
  doc
    .roundedRect(x, y, w, h, s(8))
    .lineWidth(0.8)
    .stroke('#CBD5E1');
}

function drawBackCard(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  data: IdCardPdfData,
  qrPngBuffer: Buffer
) {
  const scale = w / 242.65;
  const s = (v: number) => v * scale;

  doc.save();
  doc.roundedRect(x, y, w, h, s(8)).clip();

  // Base card background
  doc.rect(x, y, w, h).fill('#FFFFFF');

  // Top magnetic/security header band
  doc.rect(x, y + s(10), w, s(18)).fill('#0F172A');
  doc
    .fillColor('#CBD5E1')
    .font('Helvetica-Bold')
    .fontSize(s(6))
    .text(`ACCESS ZONE: ${data.accessZone.toUpperCase()}`, x + s(12), y + s(16.5), {
      width: w - s(24),
      ellipsis: true,
    });

  // QR Code container on left
  const qrBoxX = x + s(14);
  const qrBoxY = y + s(38);
  const qrSize = s(72);

  doc
    .roundedRect(qrBoxX - s(3), qrBoxY - s(3), qrSize + s(6), qrSize + s(6), s(5))
    .fill('#FFFFFF')
    .lineWidth(s(0.8))
    .stroke('#CBD5E1');
  doc.image(qrPngBuffer, qrBoxX, qrBoxY, { width: qrSize, height: qrSize });

  doc
    .fillColor('#4F46E5')
    .font('Helvetica-Bold')
    .fontSize(s(5.5))
    .text('SCAN TO VERIFY IDENTITY', qrBoxX - s(4), qrBoxY + qrSize + s(6), {
      width: qrSize + s(8),
      align: 'center',
    });

  // Right-side card details
  const detailX = x + s(98);
  const detailW = w - s(110);

  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(s(5.2))
    .text('CARD SERIAL NUMBER', detailX, y + s(37));
  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(s(7.5))
    .text(data.cardNumber, detailX, y + s(44));

  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(s(5.2))
    .text('ISSUED', detailX, y + s(58))
    .text('VALID THRU', detailX + s(66), y + s(58));
  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(s(6.8))
    .text(formatDate(data.issuedAt), detailX, y + s(65))
    .text(formatDate(data.expiresAt), detailX + s(66), y + s(65));

  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(s(5.2))
    .text('EMERGENCY CONTACT', detailX, y + s(79));
  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(s(6.5))
    .text(
      data.employee.emergencyContactName
        ? `${data.employee.emergencyContactName} (${data.employee.emergencyContactPhone || 'N/A'})`
        : env.COMPANY_PHONE,
      detailX,
      y + s(86),
      { width: detailW, ellipsis: true }
    );

  // Statutory Reg Line & Authorized signature line
  doc
    .fillColor('#475569')
    .font('Helvetica-Bold')
    .fontSize(s(4.6))
    .text(`CIN: ${env.COMPANY_CIN}  |  DPIIT: ${env.COMPANY_DPIIT_NO}`, detailX, y + s(99), {
      width: detailW,
      ellipsis: true,
    });

  doc
    .moveTo(detailX, y + s(112))
    .lineTo(detailX + s(85), y + s(112))
    .lineWidth(s(0.6))
    .stroke('#94A3B8');
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(s(4.8))
    .text('ISSUING AUTHORITY · HUMAN RESOURCES', detailX, y + s(115));

  // Bottom return notice
  doc.rect(x, y + h - s(24), w, s(24)).fill('#F8FAFC');
  doc
    .moveTo(x, y + h - s(24))
    .lineTo(x + w, y + h - s(24))
    .lineWidth(s(0.6))
    .stroke('#E2E8F0');

  doc
    .fillColor('#475569')
    .font('Helvetica')
    .fontSize(s(4.5))
    .text(
      `Property of ${env.COMPANY_NAME}. Return: ${env.COMPANY_ADDRESS} | Tel: ${env.COMPANY_PHONE}`,
      x + s(8),
      y + h - s(20.5),
      { width: w - s(16), align: 'center' }
    );

  doc.restore();

  doc
    .roundedRect(x, y, w, h, s(8))
    .lineWidth(0.8)
    .stroke('#CBD5E1');
}

export async function generateIdCardPdfBuffer(
  data: IdCardPdfData,
  layout: 'sheet' | 'cr80' = 'sheet'
): Promise<Buffer> {
  const qrPngBuffer = await QRCode.toBuffer(data.verificationUrl, {
    type: 'png',
    errorCorrectionLevel: 'H',
    margin: 1,
    width: 320,
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });

  const avatarBuffer = tryDecodeDataUrlImage(data.employee.avatarUrl);

  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];

    // CR80 exact dimensions in PDF points: 85.6mm x 53.98mm => 242.65 x 153.01 pt
    const cr80W = 242.65;
    const cr80H = 153.01;

    const doc =
      layout === 'cr80'
        ? new PDFDocument({ size: [cr80W, cr80H], margin: 0 })
        : new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36 });

    doc.on('data', (chunk) => chunks.push(chunk as Buffer));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    if (layout === 'cr80') {
      drawFrontCard(doc, 0, 0, cr80W, cr80H, data, avatarBuffer);
      doc.addPage({ size: [cr80W, cr80H], margin: 0 });
      drawBackCard(doc, 0, 0, cr80W, cr80H, data, qrPngBuffer);
    } else {
      // A4 Landscape: 841.89 x 595.28 pt
      const pageW = 841.89;
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(16)
        .text(`${env.COMPANY_NAME} — Official Employee ID Card Print Sheet`, 42, 40);
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(9.5)
        .text(
          `Employee: ${data.employee.firstName} ${data.employee.lastName} (${data.employee.employeeCode})   |   Card Serial: ${data.cardNumber}   |   Generated: ${formatDate(new Date())}`,
          42,
          62
        );

      // Divider
      doc
        .moveTo(42, 84)
        .lineTo(pageW - 42, 84)
        .lineWidth(0.75)
        .stroke('#E2E8F0');

      // Render Front & Back side by side at 1.4x CR80 scale for crisp presentation & easy print/cut
      const cardW = cr80W * 1.4; // ~339.7pt
      const cardH = cr80H * 1.4; // ~214.2pt
      const gap = 46;
      const startX = (pageW - (cardW * 2 + gap)) / 2;
      const cardY = 148;

      doc
        .fillColor('#334155')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text('FRONT SIDE — CORPORATE CREDENTIAL', startX, cardY - 22)
        .text('BACK SIDE — SECURITY & QR VERIFICATION', startX + cardW + gap, cardY - 22);

      drawFrontCard(doc, startX, cardY, cardW, cardH, data, avatarBuffer);
      drawBackCard(doc, startX + cardW + gap, cardY, cardW, cardH, data, qrPngBuffer);

      // Verification notice footer
      doc
        .roundedRect(startX, cardY + cardH + 38, cardW * 2 + gap, 68, 8)
        .fill('#F8FAFC')
        .lineWidth(0.75)
        .stroke('#E2E8F0');
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text('Cryptographic QR Verification Enabled', startX + 16, cardY + cardH + 52);
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(8.5)
        .text(
          'This credential embeds an HMAC-SHA256 signed verification token bound to the card serial number and active database status. Any tampering, expiration, or revocation immediately invalidates the badge upon scan.',
          startX + 16,
          cardY + cardH + 68,
          { width: cardW * 2 + gap - 32 }
        );
    }

    doc.end();
  });
}

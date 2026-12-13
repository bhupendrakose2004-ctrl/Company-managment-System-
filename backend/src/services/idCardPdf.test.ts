import { describe, expect, it } from 'vitest';
import { generateIdCardPdfBuffer } from './idCardPdf';

describe('ID Card PDF Engine', () => {
  const sampleData = {
    cardNumber: 'NC-ID-2026-0004',
    status: 'ACTIVE',
    accessZone: 'HQ TECH WING L10-L12',
    issuedAt: new Date('2026-01-15T00:00:00Z'),
    expiresAt: new Date('2028-01-15T00:00:00Z'),
    verificationUrl: 'https://ems.nexuscorp.io/verify/sample-signed-token',
    employee: {
      employeeCode: 'EMP-2026-0004',
      firstName: 'Siddharth',
      lastName: 'Verma',
      designation: 'Senior Cloud Engineer',
      departmentName: 'Engineering & Cloud',
      departmentCode: 'ENG',
      employmentType: 'FULL_TIME',
      bloodGroup: 'AB+',
      workLocation: 'HQ · Tower A Floor 11',
      officeAddress: 'Tower A, Cyber Hub Corporate Park, Sector 24',
      emergencyContactName: 'Sunita Verma',
      emergencyContactPhone: '+91 98110 77031',
      joinDate: new Date('2023-05-18T00:00:00Z'),
      avatarUrl: null,
    },
  };

  it('generates a valid Front & Back A4 print sheet PDF buffer', async () => {
    const buffer = await generateIdCardPdfBuffer(sampleData, 'sheet');
    expect(buffer.subarray(0, 4).toString('ascii')).toBe('%PDF');
    expect(buffer.length).toBeGreaterThan(2000);
  });

  it('generates a valid 2-page CR80 PVC printer PDF buffer', async () => {
    const buffer = await generateIdCardPdfBuffer(sampleData, 'cr80');
    expect(buffer.subarray(0, 4).toString('ascii')).toBe('%PDF');
    expect(buffer.length).toBeGreaterThan(2000);
  });
});

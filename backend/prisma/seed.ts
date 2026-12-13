import 'dotenv/config';
import bcrypt from 'bcryptjs';
import {
  AttendanceStatus,
  CardStatus,
  EmploymentStatus,
  EmploymentType,
  LeaveStatus,
  LeaveType,
  PrismaClient,
  Role,
} from '@prisma/client';
import { createSignedQrToken, generateQrNonce, hashQrToken } from '../src/utils/qrCrypto';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding NexusCorp Enterprise EMS database...');

  const passwordHash = await bcrypt.hash('Nexus@2026', 10);

  const departments = [
    {
      name: 'Engineering & Cloud',
      code: 'ENG',
      description: 'Core platform architecture, cloud infrastructure, and product engineering.',
      location: 'Tower A · Floors 10–14',
    },
    {
      name: 'People & Culture (HR)',
      code: 'HR',
      description: 'Talent acquisition, employee experience, compliance, and payroll operations.',
      location: 'Tower A · Floor 4',
    },
    {
      name: 'Finance & Governance',
      code: 'FIN',
      description: 'Corporate treasury, FP&A, procurement, and internal risk audit.',
      location: 'Tower B · Floor 8',
    },
    {
      name: 'Product & Design',
      code: 'PRD',
      description: 'Enterprise product management, UX research, and design systems.',
      location: 'Tower A · Floor 9',
    },
  ];

  const deptMap: Record<string, string> = {};
  for (const dept of departments) {
    const record = await prisma.department.upsert({
      where: { code: dept.code },
      update: dept,
      create: dept,
    });
    deptMap[dept.code] = record.id;
  }

  const seedPeople = [
    {
      email: 'admin@nexuscorp.io',
      role: Role.ADMIN,
      employeeCode: 'EMP-2026-0001',
      firstName: 'Vikram',
      lastName: 'Aditya',
      designation: 'Chief Information Officer',
      deptCode: 'ENG',
      phone: '+91 98110 44001',
      employmentType: EmploymentType.FULL_TIME,
      status: EmploymentStatus.ACTIVE,
      joinDate: new Date('2021-03-15'),
      bloodGroup: 'O+',
      workLocation: 'HQ · Executive Suite L14',
      emergencyContactName: 'Meera Aditya',
      emergencyContactPhone: '+91 98110 44002',
      salary: '4200000.00',
      accessZone: 'ALL CORPORATE & DATA CENTER ZONES',
    },
    {
      email: 'hr@nexuscorp.io',
      role: Role.HR,
      employeeCode: 'EMP-2026-0002',
      firstName: 'Ananya',
      lastName: 'Kapoor',
      designation: 'VP · People Operations',
      deptCode: 'HR',
      phone: '+91 98110 55010',
      employmentType: EmploymentType.FULL_TIME,
      status: EmploymentStatus.ACTIVE,
      joinDate: new Date('2022-01-10'),
      bloodGroup: 'A+',
      workLocation: 'HQ · Tower A Floor 4',
      emergencyContactName: 'Rajesh Kapoor',
      emergencyContactPhone: '+91 98110 55011',
      salary: '2850000.00',
      accessZone: 'HQ ALL FLOORS · HR VAULT',
    },
    {
      email: 'manager@nexuscorp.io',
      role: Role.MANAGER,
      employeeCode: 'EMP-2026-0003',
      firstName: 'Arjun',
      lastName: 'Malhotra',
      designation: 'Director of Platform Engineering',
      deptCode: 'ENG',
      phone: '+91 98110 66020',
      employmentType: EmploymentType.FULL_TIME,
      status: EmploymentStatus.ACTIVE,
      joinDate: new Date('2022-07-01'),
      bloodGroup: 'B+',
      workLocation: 'HQ · Tower A Floor 12',
      emergencyContactName: 'Kavita Malhotra',
      emergencyContactPhone: '+91 98110 66021',
      salary: '3400000.00',
      accessZone: 'HQ TECH WING L10-L14',
    },
    {
      email: 'employee@nexuscorp.io',
      role: Role.EMPLOYEE,
      employeeCode: 'EMP-2026-0004',
      firstName: 'Siddharth',
      lastName: 'Verma',
      designation: 'Senior Cloud Engineer',
      deptCode: 'ENG',
      phone: '+91 98110 77030',
      employmentType: EmploymentType.FULL_TIME,
      status: EmploymentStatus.ACTIVE,
      joinDate: new Date('2023-05-18'),
      bloodGroup: 'AB+',
      workLocation: 'HQ · Tower A Floor 11',
      emergencyContactName: 'Sunita Verma',
      emergencyContactPhone: '+91 98110 77031',
      salary: '2150000.00',
      accessZone: 'HQ TECH WING L10-L12',
    },
    {
      email: 'priya.sharma@nexuscorp.io',
      role: Role.EMPLOYEE,
      employeeCode: 'EMP-2026-0005',
      firstName: 'Priya',
      lastName: 'Sharma',
      designation: 'Principal Product Designer',
      deptCode: 'PRD',
      phone: '+91 98110 88040',
      employmentType: EmploymentType.FULL_TIME,
      status: EmploymentStatus.ACTIVE,
      joinDate: new Date('2023-09-04'),
      bloodGroup: 'O-',
      workLocation: 'HQ · Tower A Floor 9',
      emergencyContactName: 'Deepak Sharma',
      emergencyContactPhone: '+91 98110 88041',
      salary: '2400000.00',
      accessZone: 'HQ DESIGN STUDIO L9',
    },
    {
      email: 'rohan.mehta@nexuscorp.io',
      role: Role.EMPLOYEE,
      employeeCode: 'EMP-2026-0006',
      firstName: 'Rohan',
      lastName: 'Mehta',
      designation: 'Corporate Financial Controller',
      deptCode: 'FIN',
      phone: '+91 98110 99050',
      employmentType: EmploymentType.FULL_TIME,
      status: EmploymentStatus.ACTIVE,
      joinDate: new Date('2024-02-12'),
      bloodGroup: 'A-',
      workLocation: 'HQ · Tower B Floor 8',
      emergencyContactName: 'Neha Mehta',
      emergencyContactPhone: '+91 98110 99051',
      salary: '1980000.00',
      accessZone: 'HQ TOWER B L8',
    },
  ];

  const employeeIdByCode: Record<string, string> = {};

  for (const person of seedPeople) {
    const user = await prisma.user.upsert({
      where: { email: person.email },
      update: {
        role: person.role,
        passwordHash,
        isActive: true,
      },
      create: {
        email: person.email,
        passwordHash,
        role: person.role,
        isActive: true,
      },
    });

    const emp = await prisma.employee.upsert({
      where: { employeeCode: person.employeeCode },
      update: {
        userId: user.id,
        firstName: person.firstName,
        lastName: person.lastName,
        email: person.email,
        phone: person.phone,
        designation: person.designation,
        departmentId: deptMap[person.deptCode],
        employmentType: person.employmentType,
        status: person.status,
        joinDate: person.joinDate,
        bloodGroup: person.bloodGroup,
        workLocation: person.workLocation,
        emergencyContactName: person.emergencyContactName,
        emergencyContactPhone: person.emergencyContactPhone,
        salary: person.salary,
      },
      create: {
        userId: user.id,
        employeeCode: person.employeeCode,
        firstName: person.firstName,
        lastName: person.lastName,
        email: person.email,
        phone: person.phone,
        designation: person.designation,
        departmentId: deptMap[person.deptCode],
        employmentType: person.employmentType,
        status: person.status,
        joinDate: person.joinDate,
        bloodGroup: person.bloodGroup,
        workLocation: person.workLocation,
        emergencyContactName: person.emergencyContactName,
        emergencyContactPhone: person.emergencyContactPhone,
        salary: person.salary,
      },
    });

    employeeIdByCode[person.employeeCode] = emp.id;
  }

  // Assign reporting manager relationships
  await prisma.employee.update({
    where: { employeeCode: 'EMP-2026-0004' },
    data: { managerId: employeeIdByCode['EMP-2026-0003'] },
  });
  await prisma.employee.update({
    where: { employeeCode: 'EMP-2026-0005' },
    data: { managerId: employeeIdByCode['EMP-2026-0003'] },
  });

  // Assign department heads
  await prisma.department.update({
    where: { code: 'ENG' },
    data: { headId: employeeIdByCode['EMP-2026-0003'] },
  });
  await prisma.department.update({
    where: { code: 'HR' },
    data: { headId: employeeIdByCode['EMP-2026-0002'] },
  });

  // Issue active ID cards if none exist yet
  for (let i = 0; i < seedPeople.length; i++) {
    const person = seedPeople[i];
    const employeeId = employeeIdByCode[person.employeeCode];
    const existingActive = await prisma.iDCard.findFirst({
      where: { employeeId, status: CardStatus.ACTIVE },
    });

    if (!existingActive) {
      const issuedAt = new Date();
      const expiresAt = new Date(issuedAt);
      expiresAt.setFullYear(expiresAt.getFullYear() + 2);
      const cardNumber = `NC-ID-2026-${String(i + 1).padStart(4, '0')}`;
      const nonce = generateQrNonce();
      const token = createSignedQrToken({
        cn: cardNumber,
        ec: person.employeeCode,
        n: nonce,
        iat: Math.floor(issuedAt.getTime() / 1000),
        exp: Math.floor(expiresAt.getTime() / 1000),
      });

      await prisma.iDCard.create({
        data: {
          cardNumber,
          employeeId,
          qrNonce: nonce,
          qrTokenHash: hashQrToken(token),
          status: CardStatus.ACTIVE,
          accessZone: person.accessZone,
          issuedAt,
          expiresAt,
          issuedById: employeeIdByCode['EMP-2026-0002'],
        },
      });
    }
  }

  // Seed sample leave requests if empty
  const leaveCount = await prisma.leaveRequest.count();
  if (leaveCount === 0) {
    await prisma.leaveRequest.createMany({
      data: [
        {
          employeeId: employeeIdByCode['EMP-2026-0004'],
          type: LeaveType.ANNUAL,
          startDate: new Date('2026-12-21'),
          endDate: new Date('2026-12-24'),
          totalDays: 4,
          reason: 'Year-end family travel',
          status: LeaveStatus.PENDING,
        },
        {
          employeeId: employeeIdByCode['EMP-2026-0005'],
          type: LeaveType.SICK,
          startDate: new Date('2026-12-10'),
          endDate: new Date('2026-12-11'),
          totalDays: 2,
          reason: 'Seasonal flu recovery',
          status: LeaveStatus.APPROVED,
          reviewerId: employeeIdByCode['EMP-2026-0003'],
          reviewerNote: 'Approved. Take care and rest well.',
          reviewedAt: new Date('2026-12-09'),
        },
      ],
    });
  }

  // Seed today's attendance records
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (const code of ['EMP-2026-0001', 'EMP-2026-0002', 'EMP-2026-0003', 'EMP-2026-0004']) {
    const empId = employeeIdByCode[code];
    await prisma.attendanceRecord.upsert({
      where: { employeeId_date: { employeeId: empId, date: today } },
      update: {},
      create: {
        employeeId: empId,
        date: today,
        checkIn: new Date(),
        status: code === 'EMP-2026-0004' ? AttendanceStatus.REMOTE : AttendanceStatus.PRESENT,
        workMode: code === 'EMP-2026-0004' ? 'REMOTE' : 'ONSITE',
      },
    });
  }

  console.log('Seed completed! Default password for all demo users: Nexus@2026');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

export type Role = 'ADMIN' | 'HR' | 'MANAGER' | 'EMPLOYEE';
export type EmploymentStatus = 'ACTIVE' | 'ON_LEAVE' | 'SUSPENDED' | 'TERMINATED';
export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
export type CardStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type LeaveType = 'ANNUAL' | 'SICK' | 'CASUAL' | 'PARENTAL' | 'UNPAID';

export interface Department {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  location?: string | null;
  headId?: string | null;
  employeeCount?: number;
}

export interface IDCard {
  id: string;
  cardNumber: string;
  employeeId: string;
  status: CardStatus;
  accessZone: string;
  issuedAt: string;
  expiresAt: string;
  revokedAt?: string | null;
  revokeReason?: string | null;
  qrToken?: string;
  verificationUrl?: string;
  employee?: Employee;
}

export interface Employee {
  id: string;
  employeeCode: string;
  userId?: string | null;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  designation: string;
  departmentId: string;
  department?: Department;
  managerId?: string | null;
  manager?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
    designation?: string;
  } | null;
  subordinates?: Array<{
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
    designation: string;
  }>;
  employmentType: EmploymentType;
  status: EmploymentStatus;
  joinDate: string;
  dateOfBirth?: string | null;
  bloodGroup?: string | null;
  workLocation: string;
  officeAddress: string;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  avatarUrl?: string | null;
  salary?: string | number | null;
  user?: {
    id: string;
    role: Role;
    isActive: boolean;
    lastLoginAt?: string | null;
  } | null;
  idCards?: IDCard[];
}

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  isActive?: boolean;
  lastLoginAt?: string | null;
  employee: Employee | null;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  reviewerNote?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  employee?: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    designation: string;
    department?: { name: string; code: string };
  };
  reviewer?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
  } | null;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  checkIn?: string | null;
  checkOut?: string | null;
  status: 'PRESENT' | 'REMOTE' | 'HALF_DAY' | 'ABSENT' | 'ON_LEAVE';
  workMode: string;
  notes?: string | null;
  employee?: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    designation: string;
    department?: { name: string; code: string };
  };
}

export interface AuditLog {
  id: string;
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  resource: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
  createdAt: string;
}

export interface CompanyVerificationDetails {
  legalName: string;
  unitName: string;
  cin: string;
  pan: string;
  tan: string;
  dpiitCertificateNo: string;
  dpiitValidUpto: string;
  incorporationDate: string;
  udyamClassification: string;
  industrySector: string;
  officialAddress: string;
  officialPhone: string;
  officialEmail: string;
}

export interface VerificationResult {
  verified: boolean;
  status: 'VERIFIED' | 'REVOKED' | 'EXPIRED' | 'TERMINATED' | 'INVALID';
  reason: string;
  checkedAt: string;
  company?: CompanyVerificationDetails;
  credential?: {
    cardNumber: string;
    accessZone: string;
    issuedAt: string;
    expiresAt: string;
    employee: {
      employeeCode: string;
      fullName: string;
      designation: string;
      department: string;
      departmentCode: string;
      workLocation: string;
      employmentStatus: EmploymentStatus;
      avatarUrl?: string | null;
    };
  };
}

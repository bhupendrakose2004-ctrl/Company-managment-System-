import { Role } from '@prisma/client';
import { AuthUser } from '../middleware/auth';

export function isAdminOrHr(role: Role): boolean {
  return role === Role.ADMIN || role === Role.HR;
}

export function canViewFullEmployee(
  viewer: AuthUser,
  target: { id: string; departmentId: string; managerId: string | null }
): boolean {
  if (isAdminOrHr(viewer.role)) {
    return true;
  }
  if (viewer.employee?.id === target.id) {
    return true;
  }
  if (viewer.role === Role.MANAGER && viewer.employee) {
    return (
      target.managerId === viewer.employee.id ||
      target.departmentId === viewer.employee.departmentId
    );
  }
  return false;
}

export function canViewSalary(viewer: AuthUser, targetEmployeeId: string): boolean {
  return isAdminOrHr(viewer.role) || viewer.employee?.id === targetEmployeeId;
}

export function sanitizeEmployeeForViewer<
  T extends {
    id: string;
    departmentId: string;
    managerId: string | null;
    salary?: unknown;
    emergencyContactName?: string | null;
    emergencyContactPhone?: string | null;
    dateOfBirth?: Date | null;
    bloodGroup?: string | null;
  },
>(viewer: AuthUser, employee: T): Omit<T, 'salary'> & { salary?: unknown } {
  const fullAccess = canViewFullEmployee(viewer, employee);
  const salaryAccess = canViewSalary(viewer, employee.id);

  if (fullAccess && salaryAccess) {
    return employee;
  }

  const copy = { ...employee };
  if (!salaryAccess) {
    delete copy.salary;
  }
  if (!fullAccess) {
    delete copy.emergencyContactName;
    delete copy.emergencyContactPhone;
    delete copy.dateOfBirth;
    delete copy.bloodGroup;
  }
  return copy;
}

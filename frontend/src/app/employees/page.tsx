'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  PlusCircle,
  Printer,
  Search,
  Shield,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, downloadIdCardPdf } from '@/lib/api';
import type {
  Department,
  Employee,
  EmploymentStatus,
  EmploymentType,
  IDCard,
  Role,
} from '@/types';

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  designation: '',
  departmentId: '',
  managerId: '',
  employmentType: 'FULL_TIME' as EmploymentType,
  status: 'ACTIVE' as EmploymentStatus,
  joinDate: new Date().toISOString().slice(0, 10),
  bloodGroup: '',
  workLocation: 'HQ · Main Office',
  emergencyContactName: '',
  emergencyContactPhone: '',
  salary: '',
  role: 'EMPLOYEE' as Role,
  initialPassword: 'Nexus@2026',
  avatarUrl: '',
  issueIdCardNow: true,
  accessZone: 'ALL CORPORATE ZONES',
  validityYears: 2,
};

export default function EmployeesPage() {
  const { user, hasRole } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [teamOnly, setTeamOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [issuingForId, setIssuingForId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recentOnboard, setRecentOnboard] = useState<{
    employee: Employee;
    card: IDCard | null;
    initialPassword: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (deptFilter) params.set('departmentId', deptFilter);
      if (statusFilter) params.set('status', statusFilter);
      if (teamOnly) params.set('scope', 'team');

      const [empRes, deptRes] = await Promise.all([
        apiFetch<{ employees: Employee[] }>(`/employees?${params.toString()}`),
        apiFetch<{ departments: Department[] }>('/departments'),
      ]);
      setEmployees(empRes.employees);
      setDepartments(deptRes.departments);
    } finally {
      setLoading(false);
    }
  }, [search, deptFilter, statusFilter, teamOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      departmentId: departments[0]?.id || '',
    });
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (emp: Employee) => {
    setEditingId(emp.id);
    setForm({
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.email,
      phone: emp.phone || '',
      designation: emp.designation,
      departmentId: emp.departmentId,
      managerId: emp.managerId || '',
      employmentType: emp.employmentType,
      status: emp.status,
      joinDate: emp.joinDate.slice(0, 10),
      bloodGroup: emp.bloodGroup || '',
      workLocation: emp.workLocation || 'HQ · Main Office',
      emergencyContactName: emp.emergencyContactName || '',
      emergencyContactPhone: emp.emergencyContactPhone || '',
      salary: emp.salary != null ? String(emp.salary) : '',
      role: emp.user?.role || 'EMPLOYEE',
      initialPassword: 'Nexus@2026',
      avatarUrl: emp.avatarUrl || '',
      issueIdCardNow: false,
      accessZone: 'ALL CORPORATE ZONES',
      validityYears: 2,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 350 * 1024) {
      setError('Please select an image smaller than 350 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, avatarUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone || null,
        designation: form.designation,
        departmentId: form.departmentId,
        managerId: form.managerId || null,
        employmentType: form.employmentType,
        status: form.status,
        joinDate: form.joinDate,
        bloodGroup: form.bloodGroup || null,
        workLocation: form.workLocation,
        emergencyContactName: form.emergencyContactName || null,
        emergencyContactPhone: form.emergencyContactPhone || null,
        salary: form.salary ? Number(form.salary) : null,
        avatarUrl: form.avatarUrl || null,
      };

      if (editingId) {
        if (hasRole('ADMIN')) {
          payload.role = form.role;
        }
        await apiFetch(`/employees/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        payload.role = form.role;
        payload.initialPassword = form.initialPassword;
        const createdRes = await apiFetch<{ employee: Employee }>('/employees', {
          method: 'POST',
          body: JSON.stringify(payload),
        });

        let issuedCard: IDCard | null = null;
        if (form.issueIdCardNow && form.status !== 'TERMINATED') {
          const cardRes = await apiFetch<{ card: IDCard }>('/id-cards/issue', {
            method: 'POST',
            body: JSON.stringify({
              employeeId: createdRes.employee.id,
              accessZone: form.accessZone || 'ALL CORPORATE ZONES',
              validityYears: Number(form.validityYears) || 2,
            }),
          });
          issuedCard = cardRes.card;
        }

        setRecentOnboard({
          employee: createdRes.employee,
          card: issuedCard,
          initialPassword: form.initialPassword,
        });
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save employee');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickIssueId = async (emp: Employee) => {
    setIssuingForId(emp.id);
    try {
      await apiFetch('/id-cards/issue', {
        method: 'POST',
        body: JSON.stringify({
          employeeId: emp.id,
          accessZone: 'ALL CORPORATE ZONES',
          validityYears: 2,
        }),
      });
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to issue ID card');
    } finally {
      setIssuingForId(null);
    }
  };

  const handleOffboard = async (emp: Employee) => {
    if (
      !confirm(
        `Offboard ${emp.firstName} ${emp.lastName} (${emp.employeeCode})? This will revoke active ID cards and disable login.`
      )
    ) {
      return;
    }
    try {
      await apiFetch(`/employees/${emp.id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to offboard employee');
    }
  };

  return (
    <AppShell
      title="Workforce Directory"
      subtitle="Search corporate staff, inspect role permissions, and manage onboarding"
      actions={
        hasRole('ADMIN', 'HR') && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Onboard Employee
          </button>
        )
      }
    >
      <div className="space-y-5">
        {recentOnboard && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div className="space-y-1 text-xs text-emerald-950">
                  <div className="font-bold">
                    Employee Onboarded: {recentOnboard.employee.firstName}{' '}
                    {recentOnboard.employee.lastName} ({recentOnboard.employee.employeeCode})
                  </div>
                  <div className="text-emerald-800">
                    Login Email:{' '}
                    <span className="font-mono font-semibold">{recentOnboard.employee.email}</span>{' '}
                    · Password:{' '}
                    <span className="font-mono font-semibold">{recentOnboard.initialPassword}</span>
                    {recentOnboard.card && (
                      <>
                        {' '}
                        · ID Card:{' '}
                        <span className="font-mono font-semibold">
                          {recentOnboard.card.cardNumber}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {recentOnboard.card && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        downloadIdCardPdf(
                          recentOnboard.employee.id,
                          `${recentOnboard.employee.employeeCode}-${recentOnboard.card!.cardNumber}-sheet.pdf`,
                          'sheet'
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Front &amp; Back PDF
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadIdCardPdf(
                          recentOnboard.employee.id,
                          `${recentOnboard.employee.employeeCode}-${recentOnboard.card!.cardNumber}-cr80.pdf`,
                          'cr80'
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      CR80 PVC PDF
                    </button>
                  </>
                )}
                <Link
                  href={`/id-cards?employeeId=${recentOnboard.employee.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <BadgeCheck className="h-3.5 w-3.5" />
                  Open ID Card Studio
                </Link>
                <button
                  type="button"
                  onClick={() => setRecentOnboard(null)}
                  className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
                  title="Dismiss"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID (EMP-...), designation, email..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="TERMINATED">Terminated</option>
          </select>

          {user?.role === 'MANAGER' && (
            <button
              type="button"
              onClick={() => setTeamOnly((t) => !t)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                teamOnly
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              My Team Only
            </button>
          )}
        </div>

        {/* Employee Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-4 py-3.5">ID Code</th>
                  <th className="px-4 py-3.5">Department</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">ID Badge</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                      Loading workforce directory...
                    </td>
                  </tr>
                ) : employees.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                      No employees match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  employees.map((emp) => {
                    const activeCard = emp.idCards?.[0];
                    const initials = `${emp.firstName.charAt(0)}${emp.lastName.charAt(0)}`.toUpperCase();
                    return (
                      <tr key={emp.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-indigo-50 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200/70">
                              {emp.avatarUrl ? (
                                <img
                                  src={emp.avatarUrl}
                                  alt={emp.firstName}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                initials
                              )}
                            </div>
                            <div>
                              <div className="font-semibold text-slate-900">
                                {emp.firstName} {emp.lastName}
                              </div>
                              <div className="text-[11px] text-slate-500">{emp.designation}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-mono font-semibold text-slate-700">
                          {emp.employeeCode}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="font-medium text-slate-800">
                            {emp.department?.name || '—'}
                          </span>
                          <div className="text-[11px] text-slate-400">{emp.workLocation}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant={statusVariant(emp.user?.role || 'EMPLOYEE')}>
                            <Shield className="h-3 w-3" />
                            {emp.user?.role || 'EMPLOYEE'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant={statusVariant(emp.status)}>{emp.status}</Badge>
                        </td>
                        <td className="px-4 py-3.5">
                          {activeCard ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700">
                              <BadgeCheck className="h-3.5 w-3.5" />
                              {activeCard.cardNumber}
                            </span>
                          ) : (
                            <span className="text-slate-400">Not Issued</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {!activeCard &&
                              hasRole('ADMIN', 'HR') &&
                              emp.status !== 'TERMINATED' && (
                                <button
                                  type="button"
                                  disabled={issuingForId === emp.id}
                                  onClick={() => handleQuickIssueId(emp)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                                >
                                  <PlusCircle className="h-3 w-3" />
                                  {issuingForId === emp.id ? 'Issuing...' : 'Issue ID'}
                                </button>
                              )}
                            {(hasRole('ADMIN', 'HR', 'MANAGER') || user?.employee?.id === emp.id) && (
                              <Link
                                href={`/id-cards?employeeId=${emp.id}`}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                {activeCard ? 'View / PDF' : 'ID Studio'}
                              </Link>
                            )}
                            {hasRole('ADMIN', 'HR') && (
                              <button
                                type="button"
                                onClick={() => openEditModal(emp)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                                title="Edit Employee"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {hasRole('ADMIN') &&
                              emp.status !== 'TERMINATED' &&
                              user?.employee?.id !== emp.id && (
                                <button
                                  type="button"
                                  onClick={() => handleOffboard(emp)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                                  title="Offboard / Terminate"
                                >
                                  <UserX className="h-3.5 w-3.5" />
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Onboarding / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? 'Edit Employee Record' : 'Onboard New Employee'}
            </h2>
            <p className="text-xs text-slate-500">
              Provisions corporate directory profile, login credentials, and RBAC role.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    First Name
                  </label>
                  <input
                    required
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Last Name
                  </label>
                  <input
                    required
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Corporate Email
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Designation / Title
                  </label>
                  <input
                    required
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Department
                  </label>
                  <select
                    required
                    value={form.departmentId}
                    onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    System Role (RBAC)
                  </label>
                  <select
                    value={form.role}
                    disabled={Boolean(editingId && !hasRole('ADMIN'))}
                    onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
                  >
                    <option value="EMPLOYEE">EMPLOYEE</option>
                    <option value="MANAGER">MANAGER</option>
                    <option value="HR">HR</option>
                    {hasRole('ADMIN') && <option value="ADMIN">ADMIN</option>}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Employment Type
                  </label>
                  <select
                    value={form.employmentType}
                    onChange={(e) =>
                      setForm({ ...form, employmentType: e.target.value as EmploymentType })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="FULL_TIME">FULL_TIME</option>
                    <option value="PART_TIME">PART_TIME</option>
                    <option value="CONTRACT">CONTRACT</option>
                    <option value="INTERN">INTERN</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as EmploymentStatus })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="ON_LEAVE">ON_LEAVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                    <option value="TERMINATED">TERMINATED</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Join Date
                  </label>
                  <input
                    type="date"
                    required
                    value={form.joinDate}
                    onChange={(e) => setForm({ ...form, joinDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Work Location
                  </label>
                  <input
                    value={form.workLocation}
                    onChange={(e) => setForm({ ...form, workLocation: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Blood Group
                  </label>
                  <input
                    value={form.bloodGroup}
                    onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                    placeholder="O+, A+, AB+..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Emergency Contact Name
                  </label>
                  <input
                    value={form.emergencyContactName}
                    onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Emergency Phone
                  </label>
                  <input
                    value={form.emergencyContactPhone}
                    onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Annual CTC / Salary
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.salary}
                    onChange={(e) => setForm({ ...form, salary: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    ID Photo (PNG/JPG &lt;350KB)
                  </label>
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={handleAvatarUpload}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                </div>
                {!editingId && (
                  <>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Initial Account Password
                      </label>
                      <input
                        required
                        minLength={8}
                        value={form.initialPassword}
                        onChange={(e) => setForm({ ...form, initialPassword: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5 sm:col-span-2">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-900">
                        <input
                          type="checkbox"
                          checked={form.issueIdCardNow}
                          onChange={(e) =>
                            setForm({ ...form, issueIdCardNow: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                        />
                        Automatically generate &amp; issue Corporate ID Card now
                      </label>
                      {form.issueIdCardNow && (
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                              Access Zone
                            </label>
                            <input
                              value={form.accessZone}
                              onChange={(e) => setForm({ ...form, accessZone: e.target.value })}
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                              Validity (Years)
                            </label>
                            <select
                              value={form.validityYears}
                              onChange={(e) =>
                                setForm({ ...form, validityYears: Number(e.target.value) })
                              }
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                            >
                              <option value={1}>1 Year</option>
                              <option value={2}>2 Years</option>
                              <option value={3}>3 Years</option>
                              <option value={5}>5 Years</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  QrCode,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { CompanyProfileCard } from '@/components/company/CompanyProfileCard';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import type { AttendanceRecord, AuditLog } from '@/types';

interface DashboardData {
  summary: {
    totalEmployees: number;
    activeEmployees: number;
    departmentCount: number;
    activeIdCards: number;
    pendingLeaves: number;
    todayAttendanceCount: number;
  };
  departmentsBreakdown: Array<{
    id: string;
    name: string;
    code: string;
    employeeCount: number;
  }>;
  myTodayAttendance: AttendanceRecord | null;
  recentAudits: AuditLog[];
}

export default function DashboardPage() {
  const { user, hasRole } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [workMode, setWorkMode] = useState<'ONSITE' | 'REMOTE' | 'HYBRID'>('ONSITE');
  const [clockBusy, setClockBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const res = await apiFetch<DashboardData>('/dashboard/stats');
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleClockIn = async () => {
    setClockBusy(true);
    setFeedback(null);
    try {
      await apiFetch('/attendance/check-in', {
        method: 'POST',
        body: JSON.stringify({ workMode }),
      });
      setFeedback('Checked in successfully for today.');
      await loadStats();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Check-in failed');
    } finally {
      setClockBusy(false);
    }
  };

  const handleClockOut = async () => {
    setClockBusy(true);
    setFeedback(null);
    try {
      await apiFetch('/attendance/check-out', { method: 'POST' });
      setFeedback('Checked out successfully.');
      await loadStats();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Check-out failed');
    } finally {
      setClockBusy(false);
    }
  };

  const kpis = data
    ? [
        {
          label: 'Total Workforce',
          value: data.summary.totalEmployees,
          sub: `${data.summary.activeEmployees} active staff`,
          icon: Users,
          color: 'text-indigo-600 bg-indigo-50',
        },
        {
          label: 'Active ID Cards',
          value: data.summary.activeIdCards,
          sub: 'QR verified badges',
          icon: BadgeCheck,
          color: 'text-emerald-600 bg-emerald-50',
        },
        {
          label: 'Pending Leaves',
          value: data.summary.pendingLeaves,
          sub: hasRole('ADMIN', 'HR', 'MANAGER') ? 'Awaiting approval' : 'Your pending requests',
          icon: CalendarClock,
          color: 'text-amber-600 bg-amber-50',
        },
        {
          label: 'Today Check-Ins',
          value: data.summary.todayAttendanceCount,
          sub: `Across ${data.summary.departmentCount} departments`,
          icon: Clock,
          color: 'text-sky-600 bg-sky-50',
        },
      ]
    : [];

  const maxDeptCount = Math.max(
    ...(data?.departmentsBreakdown.map((d) => d.employeeCount) ?? [1]),
    1
  );

  return (
    <AppShell
      title="Executive Overview"
      subtitle={`Welcome back, ${user?.employee?.firstName || user?.email} · Role: ${user?.role}`}
      actions={
        <>
          <Link
            href="/id-cards"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <BadgeCheck className="h-4 w-4 text-indigo-600" />
            My Digital ID Card
          </Link>
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
          >
            <QrCode className="h-4 w-4" />
            QR Verify Desk
          </Link>
        </>
      }
    >
      {loading || !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white p-5 ring-1 ring-slate-200" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <CompanyProfileCard />

          {/* KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                        {kpi.label}
                      </p>
                      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                        {kpi.value}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>
                    </div>
                    <div className={`rounded-xl p-2.5 ${kpi.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Daily Attendance Widget */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Today&apos;s Attendance</h2>
                  <p className="text-xs text-slate-500">
                    {new Date().toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                {data.myTodayAttendance?.checkIn ? (
                  <Badge variant="emerald">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {data.myTodayAttendance.checkOut ? 'Completed' : 'Checked In'}
                  </Badge>
                ) : (
                  <Badge variant="amber">Not Clocked In</Badge>
                )}
              </div>

              {feedback && (
                <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-800">
                  {feedback}
                </div>
              )}

              <div className="mt-5 space-y-4">
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
                  <div>
                    <div className="text-[11px] font-medium text-slate-500 uppercase">Check In</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                      {data.myTodayAttendance?.checkIn
                        ? new Date(data.myTodayAttendance.checkIn).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '--:--'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-500 uppercase">Check Out</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                      {data.myTodayAttendance?.checkOut
                        ? new Date(data.myTodayAttendance.checkOut).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '--:--'}
                    </div>
                  </div>
                </div>

                {!data.myTodayAttendance?.checkIn && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={workMode}
                      onChange={(e) =>
                        setWorkMode(e.target.value as 'ONSITE' | 'REMOTE' | 'HYBRID')
                      }
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                    >
                      <option value="ONSITE">Onsite · HQ</option>
                      <option value="REMOTE">Remote</option>
                      <option value="HYBRID">Hybrid</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleClockIn}
                      disabled={clockBusy}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <LogIn className="h-4 w-4" />
                      Clock In Now
                    </button>
                  </div>
                )}

                {data.myTodayAttendance?.checkIn && !data.myTodayAttendance?.checkOut && (
                  <button
                    type="button"
                    onClick={handleClockOut}
                    disabled={clockBusy}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Clock Out
                  </button>
                )}
              </div>
            </div>

            {/* Department Headcount Breakdown */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Department Distribution</h2>
                  <p className="text-xs text-slate-500">Active headcount across corporate units</p>
                </div>
                <Link
                  href="/departments"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  View All
                </Link>
              </div>

              <div className="mt-5 space-y-3.5">
                {data.departmentsBreakdown.map((dept) => {
                  const pct = Math.round((dept.employeeCount / maxDeptCount) * 100);
                  return (
                    <div key={dept.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">
                          {dept.name}{' '}
                          <span className="font-mono text-[11px] text-slate-400">({dept.code})</span>
                        </span>
                        <span className="font-semibold text-slate-700 tabular-nums">
                          {dept.employeeCount} {dept.employeeCount === 1 ? 'member' : 'members'}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                          style={{ width: `${Math.max(pct, 6)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Security & Audit Feed (Admin / HR) */}
          {hasRole('ADMIN', 'HR') && data.recentAudits.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-indigo-600" />
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Recent Security &amp; Verification Events
                    </h2>
                    <p className="text-xs text-slate-500">
                      Real-time audit log across logins, ID issuances, and QR badge scans
                    </p>
                  </div>
                </div>
                <Link
                  href="/audit"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Full Audit Trail →
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase">
                      <th className="py-2.5 pr-4 font-semibold">Event</th>
                      <th className="py-2.5 pr-4 font-semibold">Actor</th>
                      <th className="py-2.5 pr-4 font-semibold">Resource</th>
                      <th className="py-2.5 font-semibold">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.recentAudits.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-4 font-mono font-semibold text-slate-800">
                          <Badge variant={statusVariant(log.action.includes('FAILED') ? 'REVOKED' : 'ACTIVE')}>
                            {log.action}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">{log.actorEmail || 'Public / Kiosk'}</td>
                        <td className="py-2.5 pr-4 text-slate-600">{log.resource}</td>
                        <td className="py-2.5 font-mono text-slate-500">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}

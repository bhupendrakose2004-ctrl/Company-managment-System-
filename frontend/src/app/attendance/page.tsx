'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Clock, LogIn, LogOut } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { apiFetch } from '@/lib/api';
import type { AttendanceRecord } from '@/types';

export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [workMode, setWorkMode] = useState<'ONSITE' | 'REMOTE' | 'HYBRID'>('ONSITE');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const loadAttendance = useCallback(async () => {
    try {
      const res = await apiFetch<{ records: AttendanceRecord[] }>('/attendance');
      setRecords(res.records);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  const handleAction = async (endpoint: '/attendance/check-in' | '/attendance/check-out') => {
    setBusy(true);
    setMsg(null);
    try {
      await apiFetch(endpoint, {
        method: 'POST',
        body: endpoint.includes('check-in') ? JSON.stringify({ workMode }) : undefined,
      });
      setMsg(endpoint.includes('check-in') ? 'Checked in for today.' : 'Checked out for today.');
      await loadAttendance();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell
      title="Attendance Register"
      subtitle="Real-time check-in/check-out logs and hybrid work mode tracking"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value as 'ONSITE' | 'REMOTE' | 'HYBRID')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="ONSITE">Onsite</option>
            <option value="REMOTE">Remote</option>
            <option value="HYBRID">Hybrid</option>
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleAction('/attendance/check-in')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <LogIn className="h-3.5 w-3.5" />
            Check In
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleAction('/attendance/check-out')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Check Out
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {msg && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-medium text-indigo-800">
            {msg}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Work Mode</th>
                  <th className="px-4 py-3.5">Check In</th>
                  <th className="px-4 py-3.5">Check Out</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                      Loading attendance records...
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                      <Clock className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                      No attendance logs yet.
                    </td>
                  </tr>
                ) : (
                  records.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {rec.employee?.firstName} {rec.employee?.lastName}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {rec.employee?.employeeCode} · {rec.employee?.department?.code}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700">
                        {new Date(rec.date).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">{rec.workMode}</td>
                      <td className="px-4 py-3.5 font-mono text-slate-700">
                        {rec.checkIn
                          ? new Date(rec.checkIn).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '--:--'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-700">
                        {rec.checkOut
                          ? new Date(rec.checkOut).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '--:--'}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={statusVariant(rec.status)}>{rec.status}</Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

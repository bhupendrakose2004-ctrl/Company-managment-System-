'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Check, Plus, X } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import type { LeaveRequest, LeaveType } from '@/types';

export default function LeavesPage() {
  const { user, hasRole } = useAuth();
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    type: 'ANNUAL' as LeaveType,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadLeaves = useCallback(async () => {
    try {
      const res = await apiFetch<{ leaves: LeaveRequest[] }>('/leaves');
      setLeaves(res.leaves);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiFetch('/leaves', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setModalOpen(false);
      setForm({ ...form, reason: '' });
      await loadLeaves();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit leave request');
    } finally {
      setSaving(false);
    }
  };

  const handleReview = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    const reviewerNote = prompt(`Optional note for ${decision.toLowerCase()}:`, '') ?? '';
    try {
      await apiFetch(`/leaves/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ decision, reviewerNote }),
      });
      await loadLeaves();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to review leave');
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await apiFetch(`/leaves/${id}/cancel`, { method: 'PATCH' });
      await loadLeaves();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to cancel leave');
    }
  };

  return (
    <AppShell
      title="Leave & Time-Off Management"
      subtitle="Submit time-off requests and manage department approvals"
      actions={
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Request Leave
        </button>
      }
    >
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <th className="px-5 py-3.5">Employee</th>
                <th className="px-4 py-3.5">Type</th>
                <th className="px-4 py-3.5">Dates</th>
                <th className="px-4 py-3.5">Days</th>
                <th className="px-4 py-3.5">Reason</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading leave requests...
                  </td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    <CalendarClock className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    No leave requests found.
                  </td>
                </tr>
              ) : (
                leaves.map((l) => {
                  const isOwn = l.employeeId === user?.employee?.id;
                  const canReview =
                    hasRole('ADMIN', 'HR', 'MANAGER') &&
                    l.status === 'PENDING' &&
                    (!isOwn || hasRole('ADMIN'));
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {l.employee?.firstName} {l.employee?.lastName}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {l.employee?.employeeCode} · {l.employee?.department?.code}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">{l.type}</td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {new Date(l.startDate).toLocaleDateString()} →{' '}
                        {new Date(l.endDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-800">
                        {l.totalDays}d
                      </td>
                      <td className="max-w-xs truncate px-4 py-3.5 text-slate-600" title={l.reason}>
                        {l.reason}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={statusVariant(l.status)}>{l.status}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {canReview && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleReview(l.id, 'APPROVED')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                              >
                                <Check className="h-3 w-3" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReview(l.id, 'REJECTED')}
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                              >
                                <X className="h-3 w-3" />
                                Reject
                              </button>
                            </>
                          )}
                          {isOwn && l.status === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => handleCancel(l.id)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Submit Leave Request</h2>
            <form onSubmit={handleApply} className="mt-4 space-y-3.5">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Leave Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as LeaveType })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="ANNUAL">Annual Leave</option>
                  <option value="SICK">Sick Leave</option>
                  <option value="CASUAL">Casual Leave</option>
                  <option value="PARENTAL">Parental Leave</option>
                  <option value="UNPAID">Unpaid Leave</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">End Date</label>
                  <input
                    type="date"
                    required
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Reason</label>
                <textarea
                  required
                  minLength={4}
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  placeholder="Provide brief context for your manager..."
                />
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
                  {saving ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

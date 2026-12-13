'use client';

import React, { useEffect, useState } from 'react';
import { FileCheck2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { apiFetch } from '@/lib/api';
import type { AuditLog } from '@/types';

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ logs: AuditLog[] }>('/audit-logs?limit=100')
      .then((res) => setLogs(res.logs))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load audit logs'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell
      title="Security & Compliance Audit Trail"
      subtitle="Immutable operational log for RBAC changes, ID issuance, and QR badge verifications"
    >
      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-medium text-rose-700">
          {error}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="px-5 py-3.5">Action</th>
                  <th className="px-4 py-3.5">Actor</th>
                  <th className="px-4 py-3.5">Resource</th>
                  <th className="px-4 py-3.5">Metadata</th>
                  <th className="px-5 py-3.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                      Loading audit trail...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                      <FileCheck2 className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                      No audit events recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono">
                        <Badge
                          variant={statusVariant(
                            log.action.includes('FAILED') ||
                              log.action.includes('REVOKED') ||
                              log.action.includes('INVALID')
                              ? 'REVOKED'
                              : 'ACTIVE'
                          )}
                        >
                          {log.action}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {log.actorEmail || 'Public Verification Desk'}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">{log.resource}</td>
                      <td className="max-w-xs truncate px-4 py-3 font-mono text-[11px] text-slate-500">
                        {log.metadata ? JSON.stringify(log.metadata) : '—'}
                      </td>
                      <td className="px-5 py-3 font-mono text-slate-500">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  );
}

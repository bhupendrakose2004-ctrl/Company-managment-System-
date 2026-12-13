'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { BadgeCheck, Ban, PlusCircle, RefreshCw, Search, ShieldAlert } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { CompanyProfileCard } from '@/components/company/CompanyProfileCard';
import { EmployeeIdCard } from '@/components/id-card/EmployeeIdCard';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import type { Employee, IDCard } from '@/types';

function IdCardsWorkspace() {
  const { user, hasRole } = useAuth();
  const searchParams = useSearchParams();
  const initialEmpId = searchParams.get('employeeId');

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [empSearch, setEmpSearch] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  const [empDetail, setEmpDetail] = useState<Employee | null>(null);
  const [cards, setCards] = useState<IDCard[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingCard, setLoadingCard] = useState(false);

  const [accessZone, setAccessZone] = useState('ALL CORPORATE ZONES');
  const [validityYears, setValidityYears] = useState(2);
  const [issuing, setIssuing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchScopeEmployees() {
      try {
        if (user?.role === 'EMPLOYEE' && user.employee) {
          setEmployees([user.employee]);
          setSelectedEmpId(user.employee.id);
        } else {
          const scopeQuery = user?.role === 'MANAGER' ? '?scope=team' : '';
          const res = await apiFetch<{ employees: Employee[] }>(`/employees${scopeQuery}`);
          setEmployees(res.employees);
          const pick =
            (initialEmpId && res.employees.find((e) => e.id === initialEmpId)?.id) ||
            user?.employee?.id ||
            res.employees[0]?.id ||
            '';
          setSelectedEmpId(pick);
        }
      } finally {
        setLoadingList(false);
      }
    }
    if (user) {
      fetchScopeEmployees();
    }
  }, [user, initialEmpId]);

  const loadEmployeeCard = useCallback(async (employeeId: string) => {
    if (!employeeId) return;
    setLoadingCard(true);
    setError(null);
    try {
      const res = await apiFetch<{ employee: Employee; cards: IDCard[] }>(
        `/id-cards/employee/${employeeId}`
      );
      setEmpDetail(res.employee);
      setCards(res.cards);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load ID card details');
    } finally {
      setLoadingCard(false);
    }
  }, []);

  useEffect(() => {
    if (selectedEmpId) {
      loadEmployeeCard(selectedEmpId);
    }
  }, [selectedEmpId, loadEmployeeCard]);

  const handleIssueCard = async () => {
    if (!selectedEmpId) return;
    setIssuing(true);
    setError(null);
    try {
      await apiFetch('/id-cards/issue', {
        method: 'POST',
        body: JSON.stringify({
          employeeId: selectedEmpId,
          accessZone,
          validityYears,
        }),
      });
      await loadEmployeeCard(selectedEmpId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to issue ID card');
    } finally {
      setIssuing(false);
    }
  };

  const handleRevokeCard = async (cardId: string) => {
    const reason = prompt('Reason for revoking this corporate ID card:', 'Lost / Replaced');
    if (!reason) return;
    try {
      await apiFetch(`/id-cards/${cardId}/revoke`, {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      });
      await loadEmployeeCard(selectedEmpId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke ID card');
    }
  };

  const activeOrLatestCard = cards.find((c) => c.status === 'ACTIVE') ?? cards[0] ?? null;
  const filteredEmployees = employees.filter((e) => {
    const q = empSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      `${e.firstName} ${e.lastName}`.toLowerCase().includes(q) ||
      e.employeeCode.toLowerCase().includes(q) ||
      e.designation.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell
      title="Corporate ID Card Studio"
      subtitle="Front & Back PVC CR80 badge preview, PDF export, and QR credential lifecycle"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Employee Selector */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4">
          <h2 className="px-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
            Credential Holders ({filteredEmployees.length})
          </h2>
          <div className="relative mt-2.5">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={empSearch}
              onChange={(e) => setEmpSearch(e.target.value)}
              placeholder="Search employee name or ID..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="mt-3 max-h-[500px] space-y-1.5 overflow-y-auto pr-1">
            {loadingList ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading staff...</div>
            ) : filteredEmployees.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No matching employees.</div>
            ) : (
              filteredEmployees.map((emp) => {
                const selected = emp.id === selectedEmpId;
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => setSelectedEmpId(emp.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                      selected
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold">
                        {emp.firstName} {emp.lastName}
                      </div>
                      <div
                        className={`truncate text-[11px] ${
                          selected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {emp.employeeCode} · {emp.designation}
                      </div>
                    </div>
                    <BadgeCheck
                      className={`h-4 w-4 shrink-0 ${
                        selected ? 'text-indigo-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Card Preview & Issuance Controls */}
        <div className="space-y-6 lg:col-span-8">
          {error && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {loadingCard ? (
            <div className="h-72 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
          ) : empDetail && activeOrLatestCard ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <EmployeeIdCard employee={empDetail} card={activeOrLatestCard} />
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <BadgeCheck className="mx-auto h-10 w-10 text-slate-300" />
              <h3 className="mt-3 text-sm font-bold text-slate-900">No ID Card Issued Yet</h3>
              <p className="mt-1 text-xs text-slate-500">
                HR or Admin can issue a signed corporate ID badge below.
              </p>
            </div>
          )}

          {/* Admin / HR Issuance & Lifecycle Controls */}
          {hasRole('ADMIN', 'HR') && empDetail && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900">
                Issue or Re-Issue Corporate ID Credential
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Issuing a new card generates a fresh cryptographic QR nonce and automatically
                revokes any previously active badge.
              </p>

              <div className="mt-4 flex flex-wrap items-end gap-3">
                <div className="min-w-[200px] flex-1">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Facility Access Zone
                  </label>
                  <input
                    value={accessZone}
                    onChange={(e) => setAccessZone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
                  />
                </div>
                <div className="w-36">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Validity (Years)
                  </label>
                  <select
                    value={validityYears}
                    onChange={(e) => setValidityYears(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
                  >
                    <option value={1}>1 Year</option>
                    <option value={2}>2 Years</option>
                    <option value={3}>3 Years</option>
                    <option value={5}>5 Years</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleIssueCard}
                  disabled={issuing}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  {activeOrLatestCard ? (
                    <RefreshCw className="h-3.5 w-3.5" />
                  ) : (
                    <PlusCircle className="h-3.5 w-3.5" />
                  )}
                  {issuing
                    ? 'Issuing...'
                    : activeOrLatestCard
                      ? 'Re-Issue New Card'
                      : 'Issue ID Card'}
                </button>
              </div>
            </div>
          )}

          {/* Card Issuance History */}
          {cards.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="mb-3 text-sm font-bold text-slate-900">Credential Issuance History</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                      <th className="py-2 pr-4">Card Serial</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 pr-4">Access Zone</th>
                      <th className="py-2 pr-4">Issued</th>
                      <th className="py-2 pr-4">Expires</th>
                      {hasRole('ADMIN', 'HR') && <th className="py-2 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cards.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2.5 pr-4 font-mono font-semibold text-slate-800">
                          {c.cardNumber}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge variant={statusVariant(c.status)}>{c.status}</Badge>
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">{c.accessZone}</td>
                        <td className="py-2.5 pr-4 text-slate-600">
                          {new Date(c.issuedAt).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">
                          {new Date(c.expiresAt).toLocaleDateString()}
                        </td>
                        {hasRole('ADMIN', 'HR') && (
                          <td className="py-2.5 text-right">
                            {c.status === 'ACTIVE' && (
                              <button
                                type="button"
                                onClick={() => handleRevokeCard(c.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <Ban className="h-3 w-3" />
                                Revoke
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <CompanyProfileCard title="Company Details Embedded in QR Verification" />
        </div>
      </div>
    </AppShell>
  );
}

export default function IdCardsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-xs text-slate-500">
          Loading ID Card Studio...
        </div>
      }
    >
      <IdCardsWorkspace />
    </Suspense>
  );
}

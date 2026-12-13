'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  FileBadge2,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Badge, statusVariant } from '@/components/ui/Badge';
import { getApiBase } from '@/lib/api';
import type { VerificationResult } from '@/types';

export default function VerifyTokenResultPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token || '';

  const [result, setResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function verify() {
      setLoading(true);
      try {
        const res = await fetch(`${getApiBase()}/verify/${encodeURIComponent(token)}`);
        const data = (await res.json()) as VerificationResult;
        setResult(data);
      } catch {
        setResult({
          verified: false,
          status: 'INVALID',
          reason: 'Unable to reach verification authority service.',
          checkedAt: new Date().toISOString(),
        });
      } finally {
        setLoading(false);
      }
    }
    if (token) {
      verify();
    }
  }, [token]);

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-12 text-white">
      <div className="mx-auto max-w-lg space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Verify Another Badge
          </Link>
          <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Jay Kishan Technology Security
          </span>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-10 text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
            <p className="mt-4 text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Validating Cryptographic Signature...
            </p>
          </div>
        ) : result ? (
          <div className="overflow-hidden rounded-3xl border border-slate-800 bg-white text-slate-900 shadow-2xl">
            {/* Status Banner */}
            <div
              className={`px-6 py-6 text-white ${
                result.verified
                  ? 'bg-gradient-to-r from-emerald-700 to-emerald-600'
                  : 'bg-gradient-to-r from-rose-700 to-rose-600'
              }`}
            >
              <div className="flex items-center gap-3">
                {result.verified ? (
                  <ShieldCheck className="h-9 w-9 shrink-0" />
                ) : result.status === 'INVALID' ? (
                  <XCircle className="h-9 w-9 shrink-0" />
                ) : (
                  <ShieldAlert className="h-9 w-9 shrink-0" />
                )}
                <div>
                  <div className="text-xs font-bold tracking-widest uppercase opacity-90">
                    Credential Verification Result
                  </div>
                  <div className="text-2xl font-extrabold tracking-tight">{result.status}</div>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed opacity-95">{result.reason}</p>
            </div>

            {/* Credential Details */}
            {result.credential && (
              <div className="space-y-5 p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-indigo-200 bg-indigo-50 text-xl font-bold text-indigo-800">
                    {result.credential.employee.avatarUrl ? (
                      <img
                        src={result.credential.employee.avatarUrl}
                        alt={result.credential.employee.fullName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      result.credential.employee.fullName
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold text-slate-900">
                      {result.credential.employee.fullName}
                    </h2>
                    <p className="truncate text-xs font-semibold text-indigo-600">
                      {result.credential.employee.designation}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-700">
                        {result.credential.employee.employeeCode}
                      </span>
                      <Badge variant={statusVariant(result.credential.employee.employmentStatus)}>
                        {result.credential.employee.employmentStatus}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <div>
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
                      <Building2 className="h-3 w-3" />
                      Department
                    </div>
                    <div className="mt-0.5 font-semibold text-slate-800">
                      {result.credential.employee.department} (
                      {result.credential.employee.departmentCode})
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
                      <MapPin className="h-3 w-3" />
                      Work Location
                    </div>
                    <div className="mt-0.5 font-semibold text-slate-800">
                      {result.credential.employee.workLocation}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
                      <BadgeCheck className="h-3 w-3" />
                      Card Serial
                    </div>
                    <div className="mt-0.5 font-mono font-bold text-slate-800">
                      {result.credential.cardNumber}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-slate-400 uppercase">
                      Valid Thru
                    </div>
                    <div className="mt-0.5 font-semibold text-slate-800">
                      {new Date(result.credential.expiresAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="col-span-2 border-t border-slate-200 pt-2">
                    <div className="text-[10px] font-semibold text-slate-400 uppercase">
                      Authorized Access Zone
                    </div>
                    <div className="mt-0.5 font-bold text-slate-900">
                      {result.credential.accessZone}
                    </div>
                  </div>
                </div>

                {result.company && (
                  <div className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 text-xs">
                    <div className="flex items-center justify-between gap-2 border-b border-indigo-100 pb-2">
                      <div className="flex items-center gap-2">
                        <FileBadge2 className="h-4 w-4 text-indigo-600" />
                        <div>
                          <div className="text-[10px] font-bold tracking-wider text-indigo-600 uppercase">
                            Issuing Company &amp; Statutory Details
                          </div>
                          <div className="text-sm font-bold text-slate-900">
                            {result.company.legalName}
                          </div>
                        </div>
                      </div>
                      <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800">
                        DPIIT Startup
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          CIN (MCA)
                        </div>
                        <div className="mt-0.5 font-mono font-bold text-slate-800">
                          {result.company.cin}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          DPIIT Certificate No.
                        </div>
                        <div className="mt-0.5 font-mono font-bold text-slate-800">
                          {result.company.dpiitCertificateNo}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          Company PAN
                        </div>
                        <div className="mt-0.5 font-mono font-bold text-slate-800">
                          {result.company.pan}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          Company TAN
                        </div>
                        <div className="mt-0.5 font-mono font-bold text-slate-800">
                          {result.company.tan}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          Incorporated On
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-800">
                          {result.company.incorporationDate}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          DPIIT Valid Upto
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-800">
                          {result.company.dpiitValidUpto}
                        </div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          MSME / Udyam Classification
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-800">
                          {result.company.udyamClassification} · Unit: {result.company.unitName}
                        </div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          Industry &amp; Activity (NIC)
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-800">
                          {result.company.industrySector}
                        </div>
                      </div>
                      <div className="col-span-2">
                        <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
                          <MapPin className="h-3 w-3" />
                          Registered / Official Address
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-800">
                          {result.company.officialAddress}
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
                          <Phone className="h-3 w-3" />
                          Official Phone
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-800">
                          {result.company.officialPhone}
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
                          <Mail className="h-3 w-3" />
                          Official Email
                        </div>
                        <div className="mt-0.5 truncate font-semibold text-slate-800">
                          {result.company.officialEmail}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 text-center font-mono text-[11px] text-slate-500">
              Verified at {new Date(result.checkedAt).toLocaleString()}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

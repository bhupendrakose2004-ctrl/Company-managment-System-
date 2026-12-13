'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, QrCode, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { CompanyProfileCard } from '@/components/company/CompanyProfileCard';

export default function VerifyPortalPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [input, setInput] = useState('');

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = input.trim();
    if (!raw) return;

    // Accept either a full verification URL or a raw signed token
    let token = raw;
    try {
      if (raw.includes('/verify/')) {
        token = raw.split('/verify/').pop() || raw;
      }
    } catch {
      // keep raw
    }
    router.push(`/verify/${encodeURIComponent(decodeURIComponent(token))}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-12 text-white">
      <div className="mx-auto max-w-xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-xs font-bold">
              JK
            </div>
            <div>
              <div className="text-sm font-bold">Jay Kishan Technology Security Desk</div>
              <div className="text-[11px] text-slate-400">Cryptographic QR Verification Portal</div>
            </div>
          </div>
          <Link
            href={user ? '/dashboard' : '/login'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {user ? 'Back to Dashboard' : 'Corporate Sign In'}
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            HMAC-SHA256 + Live Registry Check
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight">Verify Employee Credential</h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Scan any Jay Kishan Technology Private Limited Employee ID Card QR code with a
            smartphone camera to open its verification link, or paste the signed token /
            verification URL below.
          </p>

          <form onSubmit={handleVerify} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Signed QR Token or Verification URL
              </label>
              <textarea
                rows={3}
                required
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste QR token (eyJ...) or full https://.../verify/... URL"
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 p-3.5 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
            >
              <QrCode className="h-4 w-4" />
              Verify Credential Authenticity
            </button>
          </form>
        </div>

        <CompanyProfileCard variant="dark" title="Issuing Company & Statutory Profile" />
      </div>
    </div>
  );
}

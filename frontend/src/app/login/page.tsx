'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BadgeCheck,
  Building2,
  Lock,
  Mail,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { CompanyProfileCard } from '@/components/company/CompanyProfileCard';

const DEMO_ACCOUNTS = [
  { role: 'ADMIN', label: 'Administrator', email: 'admin@nexuscorp.io', desc: 'Full system & RBAC' },
  { role: 'HR', label: 'HR Operations', email: 'hr@nexuscorp.io', desc: 'Staff & ID Card Ops' },
  { role: 'MANAGER', label: 'Dept Manager', email: 'manager@nexuscorp.io', desc: 'Team & Leave Approvals' },
  { role: 'EMPLOYEE', label: 'Employee', email: 'employee@nexuscorp.io', desc: 'Self-Service & ID Badge' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('admin@nexuscorp.io');
  const [password, setPassword] = useState('Nexus@2026');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left Enterprise Brand Showcase */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-12 text-white lg:col-span-6 lg:flex">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold shadow-md">
            JK
          </div>
          <div>
            <div className="text-base font-bold tracking-tight">
              Jay Kishan Technology Private Limited
            </div>
            <div className="text-xs text-slate-400">Workforce &amp; Identity Governance</div>
          </div>
        </div>

        <div className="relative space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Cloud Run + Cloud SQL Ready Architecture
          </div>
          <h2 className="text-4xl leading-tight font-bold tracking-tight">
            Unified Workforce Operations &amp; Cryptographic ID Credentials
          </h2>
          <p className="max-w-lg text-sm leading-relaxed text-slate-300">
            Manage corporate directories, multi-tier role permissions, leave workflows, daily
            attendance, and dual-sided CR80 PDF ID cards with tamper-proof HMAC-SHA256 QR
            verification.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <BadgeCheck className="h-5 w-5 text-indigo-400" />
              <div className="mt-2 text-sm font-semibold">Front &amp; Back PDF Badges</div>
              <p className="mt-1 text-xs text-slate-400">
                Print-ready A4 sheets and exact CR80 2-page PVC exports.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <QrCode className="h-5 w-5 text-emerald-400" />
              <div className="mt-2 text-sm font-semibold">Real-Time QR Security</div>
              <p className="mt-1 text-xs text-slate-400">
                Signed verification tokens with instant revocation enforcement.
              </p>
            </div>
          </div>

          <CompanyProfileCard variant="dark" compact title="Verified Corporate Credentials" />
        </div>

        <div className="relative flex items-center justify-between border-t border-slate-800/80 pt-6 text-xs text-slate-400">
          <span>RBAC: Admin · HR · Manager · Employee</span>
          <Link href="/verify" className="font-semibold text-indigo-400 hover:text-indigo-300">
            Open Public QR Verify Desk →
          </Link>
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="flex flex-col justify-center bg-slate-50 px-6 py-12 sm:px-12 lg:col-span-6">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-xs font-bold text-white">
              JK
            </div>
            <span className="text-base font-bold text-slate-900">
              Jay Kishan Technology Pvt. Ltd.
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Sign in to Corporate Portal
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Enter your corporate credentials to access your role workspace.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Corporate Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  placeholder="name@nexuscorp.io"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          {/* Quick Role Demo Presets */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-700 uppercase">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                Seeded Demo Role Presets
              </div>
              <span className="font-mono text-[11px] text-slate-400">Pass: Nexus@2026</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.role}
                  type="button"
                  onClick={() => {
                    setEmail(acct.email);
                    setPassword('Nexus@2026');
                  }}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    email === acct.email
                      ? 'border-indigo-500 bg-indigo-50/70'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{acct.label}</span>
                    <Building2 className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{acct.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="text-center text-xs text-slate-500">
            Security Desk?{' '}
            <Link href="/verify" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Verify an Employee QR Badge
            </Link>
          </div>

          <div className="lg:hidden">
            <CompanyProfileCard compact />
          </div>
        </div>
      </div>
    </div>
  );
}

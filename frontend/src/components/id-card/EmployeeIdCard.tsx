'use client';

import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FlipHorizontal2,
  Printer,
  ShieldCheck,
  ShieldAlert,
  LayoutGrid,
} from 'lucide-react';
import type { Employee, IDCard } from '@/types';
import { downloadIdCardPdf } from '@/lib/api';
import Link from 'next/link';

interface EmployeeIdCardProps {
  employee: Employee;
  card: IDCard;
  showActions?: boolean;
}

function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function CardFront({ employee, card }: { employee: Employee; card: IDCard }) {
  const companyName =
    process.env.NEXT_PUBLIC_COMPANY_NAME || 'Jay Kishan Technology Private Limited';
  const initials = `${employee.firstName.charAt(0)}${employee.lastName.charAt(0)}`.toUpperCase();
  const isActive = card.status === 'ACTIVE' && employee.status !== 'TERMINATED';

  return (
    <div className="relative h-[240px] w-[382px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg select-none">
      {/* Corporate Navy Header */}
      <div className="relative flex h-[62px] items-center justify-between gap-2 bg-slate-900 px-4 text-white">
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-indigo-900/60 to-transparent"
          aria-hidden="true"
        />
        <div className="relative flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold shadow-inner">
            JK
          </div>
          <div className="min-w-0">
            <div className="text-[10px] leading-tight font-bold tracking-wide uppercase">
              {companyName}
            </div>
            <div className="text-[8.5px] tracking-widest text-slate-400 uppercase">
              Corporate Identity Credential
            </div>
          </div>
        </div>
        <span
          className={`relative shrink-0 rounded-full px-2.5 py-0.5 text-[9px] font-bold tracking-wider uppercase ${
            isActive ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
          }`}
        >
          {card.status}
        </span>
      </div>

      {/* Indigo Security Accent Strip */}
      <div className="h-1 w-full bg-gradient-to-r from-indigo-600 via-sky-500 to-indigo-600" />

      {/* Main Content */}
      <div className="flex gap-4 px-4 pt-3.5 pb-2">
        {/* Photo / Monogram */}
        <div className="flex h-[84px] w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-indigo-200 bg-indigo-50 text-2xl font-bold text-indigo-800 shadow-xs">
          {employee.avatarUrl ? (
            <img
              src={employee.avatarUrl}
              alt={`${employee.firstName} ${employee.lastName}`}
              className="h-full w-full object-cover"
            />
          ) : (
            initials
          )}
        </div>

        {/* Identity Details */}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[16px] font-bold tracking-tight text-slate-900">
            {employee.firstName} {employee.lastName}
          </h3>
          <p className="truncate text-xs font-semibold text-indigo-600">{employee.designation}</p>

          <div className="mt-1.5 inline-flex max-w-full items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
            <span className="truncate">
              {employee.department?.code || 'CORP'} · {employee.department?.name || 'Corporate'}
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <div>
              <div className="text-[8.5px] font-medium tracking-wider text-slate-400 uppercase">
                Employee ID
              </div>
              <div className="font-mono text-[11px] font-bold text-slate-900">
                {employee.employeeCode}
              </div>
            </div>
            <div>
              <div className="text-[8.5px] font-medium tracking-wider text-slate-400 uppercase">
                Joined
              </div>
              <div className="text-[11px] font-semibold text-slate-900">
                {formatShortDate(employee.joinDate)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Metadata Bar */}
      <div className="absolute inset-x-0 bottom-0 grid grid-cols-3 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2">
        <div>
          <div className="text-[8px] font-medium tracking-wider text-slate-400 uppercase">
            Work Location
          </div>
          <div className="truncate text-[10px] font-semibold text-slate-800">
            {employee.workLocation}
          </div>
        </div>
        <div>
          <div className="text-[8px] font-medium tracking-wider text-slate-400 uppercase">
            Blood Group
          </div>
          <div className="text-[10px] font-bold text-slate-800">{employee.bloodGroup || 'N/A'}</div>
        </div>
        <div>
          <div className="text-[8px] font-medium tracking-wider text-slate-400 uppercase">Type</div>
          <div className="text-[10px] font-semibold text-slate-800">
            {employee.employmentType.replace('_', ' ')}
          </div>
        </div>
      </div>
    </div>
  );
}

function CardBack({ employee, card }: { employee: Employee; card: IDCard }) {
  const companyName =
    process.env.NEXT_PUBLIC_COMPANY_NAME || 'Jay Kishan Technology Private Limited';
  const verifyValue =
    card.verificationUrl ||
    (card.qrToken
      ? `${typeof window !== 'undefined' ? window.location.origin : ''}/verify/${encodeURIComponent(card.qrToken)}`
      : card.cardNumber);

  return (
    <div className="relative h-[240px] w-[382px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg select-none">
      {/* Top Security Access Band */}
      <div className="mt-3 flex h-7 items-center justify-between bg-slate-900 px-4 text-slate-200">
        <span className="truncate text-[9.5px] font-bold tracking-wider uppercase">
          Access Zone: {card.accessZone}
        </span>
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
      </div>

      {/* Main Content */}
      <div className="flex gap-4 px-4 pt-3.5">
        {/* QR Code Box */}
        <div className="flex flex-col items-center">
          <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
            <QRCodeSVG value={verifyValue} size={96} level="H" fgColor="#0F172A" />
          </div>
          <span className="mt-1.5 text-[8.5px] font-bold tracking-wider text-indigo-600 uppercase">
            Scan to Verify
          </span>
        </div>

        {/* Credential Metadata */}
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <div className="text-[8.5px] font-medium tracking-wider text-slate-400 uppercase">
              Card Serial Number
            </div>
            <div className="font-mono text-xs font-bold text-slate-900">{card.cardNumber}</div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-[8.5px] font-medium tracking-wider text-slate-400 uppercase">
                Issued Date
              </div>
              <div className="text-[11px] font-semibold text-slate-900">
                {formatShortDate(card.issuedAt)}
              </div>
            </div>
            <div>
              <div className="text-[8.5px] font-medium tracking-wider text-slate-400 uppercase">
                Valid Thru
              </div>
              <div className="text-[11px] font-semibold text-slate-900">
                {formatShortDate(card.expiresAt)}
              </div>
            </div>
          </div>

          <div>
            <div className="text-[8.5px] font-medium tracking-wider text-slate-400 uppercase">
              Emergency Contact
            </div>
            <div className="truncate text-[10.5px] font-semibold text-slate-800">
              {employee.emergencyContactName
                ? `${employee.emergencyContactName} (${employee.emergencyContactPhone || 'N/A'})`
                : 'Company Desk · +91 96691 15169'}
            </div>
          </div>

          <div className="pt-0.5">
            <div className="text-[7.5px] font-semibold tracking-wider text-slate-500">
              CIN: U46201MP2026PTC087216 · DPIIT: DIPP291555
            </div>
            <div className="mt-1 w-36 border-t border-slate-300 pt-0.5 text-[8px] tracking-wider text-slate-500 uppercase">
              Issuing Authority · HR Ops
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Notice */}
      <div className="absolute inset-x-0 bottom-0 border-t border-slate-200 bg-slate-50 px-3 py-1.5 text-center text-[8px] leading-tight text-slate-500">
        Property of {companyName}. Return to 10, 08, Sasundra, Amla, Betul, Bhopal - 460557, MP ·
        +91 96691 15169
      </div>
    </div>
  );
}

export function EmployeeIdCard({ employee, card, showActions = true }: EmployeeIdCardProps) {
  const [viewMode, setViewMode] = useState<'dual' | 'flip'>('dual');
  const [flipped, setFlipped] = useState(false);
  const [downloading, setDownloading] = useState<'sheet' | 'cr80' | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCopyVerifyLink = async () => {
    if (!card.qrToken) return;
    const url =
      card.verificationUrl ||
      `${window.location.origin}/verify/${encodeURIComponent(card.qrToken)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setError('Could not copy verification link');
    }
  };

  const handleDownloadPdf = async (layout: 'sheet' | 'cr80') => {
    setError(null);
    setDownloading(layout);
    try {
      await downloadIdCardPdf(
        employee.id,
        `${employee.employeeCode}-${card.cardNumber}-${layout}.pdf`,
        layout
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF download failed');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('dual')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'dual'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Front &amp; Back
          </button>
          <button
            type="button"
            onClick={() => setViewMode('flip')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'flip'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FlipHorizontal2 className="h-3.5 w-3.5" />
            3D Interactive Flip
          </button>
        </div>

        {showActions && (
          <div className="flex flex-wrap items-center gap-2">
            {card.qrToken && (
              <>
                <Link
                  href={`/verify/${encodeURIComponent(card.qrToken)}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-indigo-600" />
                  Test QR Verification
                </Link>
                <button
                  type="button"
                  onClick={handleCopyVerifyLink}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
                >
                  {copiedLink ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-slate-500" />
                  )}
                  {copiedLink ? 'Copied Link!' : 'Copy Verify Link'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => handleDownloadPdf('sheet')}
              disabled={downloading !== null}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {downloading === 'sheet' ? 'Generating...' : 'Download Front & Back PDF'}
            </button>
            <button
              type="button"
              onClick={() => handleDownloadPdf('cr80')}
              disabled={downloading !== null}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
            >
              <Printer className="h-3.5 w-3.5" />
              {downloading === 'cr80' ? 'Generating...' : 'CR80 PVC PDF'}
            </button>
          </div>
        )}
      </div>

      {card.status === 'REVOKED' && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
          <span>
            This credential has been revoked
            {card.revokeReason ? `: ${card.revokeReason}` : '.'} QR verification will reject scans.
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Card Canvas */}
      {viewMode === 'dual' ? (
        <div className="flex flex-wrap items-start gap-6">
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Front Side · Identity
            </div>
            <CardFront employee={employee} card={card} />
          </div>
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Back Side · Cryptographic QR
            </div>
            <CardBack employee={employee} card={card} />
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 py-2">
          <div
            onClick={() => setFlipped((f) => !f)}
            className="perspective-1200 cursor-pointer"
            title="Click card to flip"
          >
            <div
              className={`preserve-3d relative h-[240px] w-[382px] transition-transform duration-500 ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              <div className="backface-hidden absolute inset-0">
                <CardFront employee={employee} card={card} />
              </div>
              <div className="backface-hidden rotate-y-180 absolute inset-0">
                <CardBack employee={employee} card={card} />
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <FlipHorizontal2 className="h-3.5 w-3.5" />
            Click card to view {flipped ? 'Front Side' : 'Back Side (QR Code)'}
          </button>
        </div>
      )}
    </div>
  );
}

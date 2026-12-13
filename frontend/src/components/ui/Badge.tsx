'use client';

import React from 'react';

type BadgeVariant =
  | 'emerald'
  | 'indigo'
  | 'slate'
  | 'amber'
  | 'rose'
  | 'sky';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  slate: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  rose: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  sky: 'bg-sky-50 text-sky-700 ring-sky-600/20',
};

export function Badge({
  children,
  variant = 'slate',
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${VARIANT_CLASSES[variant]}`}
    >
      {children}
    </span>
  );
}

export function statusVariant(status: string): BadgeVariant {
  switch (status) {
    case 'ACTIVE':
    case 'APPROVED':
    case 'VERIFIED':
    case 'PRESENT':
      return 'emerald';
    case 'REMOTE':
    case 'FULL_TIME':
    case 'HR':
      return 'indigo';
    case 'ON_LEAVE':
    case 'PENDING':
    case 'HALF_DAY':
    case 'MANAGER':
      return 'amber';
    case 'REVOKED':
    case 'REJECTED':
    case 'TERMINATED':
    case 'SUSPENDED':
    case 'INVALID':
    case 'EXPIRED':
      return 'rose';
    case 'ADMIN':
      return 'sky';
    default:
      return 'slate';
  }
}

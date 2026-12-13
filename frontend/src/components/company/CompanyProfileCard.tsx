'use client';

import React, { useEffect, useState } from 'react';
import { FileBadge2, Mail, MapPin, Phone } from 'lucide-react';
import { getApiBase } from '@/lib/api';
import type { CompanyVerificationDetails } from '@/types';

export const DEFAULT_COMPANY_DETAILS: CompanyVerificationDetails = {
  legalName: 'Jay Kishan Technology Private Limited',
  unitName: 'Jay Kishan Technology',
  cin: 'U46201MP2026PTC087216',
  pan: 'AAHCJ6289L',
  tan: 'BPLJ06732F',
  dpiitCertificateNo: 'DIPP291555',
  dpiitValidUpto: '24-09-2036',
  incorporationDate: '25-09-2026',
  udyamClassification: 'Micro Enterprise (Services) · Udyam Reg: 12-05-2026',
  industrySector: 'Agriculture & Agri-Tech | IT & Computer Services (NIC 62099, 74909)',
  officialAddress:
    '10, 08, Sasundra, Block Amla, Bank of Maharashtra Road, Betul, Bhopal - 460557, Madhya Pradesh',
  officialPhone: '+91 96691 15169',
  officialEmail: 'tusharbarskar8@gmail.com',
};

export function useCompanyDetails(): CompanyVerificationDetails {
  const [company, setCompany] = useState<CompanyVerificationDetails>(DEFAULT_COMPANY_DETAILS);

  useEffect(() => {
    let active = true;
    fetch(`${getApiBase()}/company`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { company?: CompanyVerificationDetails } | null) => {
        if (active && data?.company) {
          setCompany(data.company);
        }
      })
      .catch(() => {
        // fallback to DEFAULT_COMPANY_DETAILS
      });
    return () => {
      active = false;
    };
  }, []);

  return company;
}

export function CompanyProfileCard({
  variant = 'light',
  compact = false,
  title = 'Company Registration & Statutory Profile',
}: {
  variant?: 'light' | 'dark';
  compact?: boolean;
  title?: string;
}) {
  const company = useCompanyDetails();
  const isDark = variant === 'dark';

  return (
    <div
      className={
        isDark
          ? 'rounded-2xl border border-slate-800 bg-slate-900/80 p-4 text-xs text-slate-200'
          : 'rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-800 shadow-xs'
      }
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${
          isDark ? 'border-slate-800' : 'border-slate-100'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
              isDark ? 'bg-indigo-500/20 text-indigo-300' : 'bg-indigo-50 text-indigo-600'
            }`}
          >
            <FileBadge2 className="h-4 w-4" />
          </div>
          <div>
            <div
              className={`text-[10px] font-bold tracking-wider uppercase ${
                isDark ? 'text-indigo-300' : 'text-indigo-600'
              }`}
            >
              {title}
            </div>
            <div className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {company.legalName}
            </div>
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
            isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-indigo-50 text-indigo-700'
          }`}
        >
          DPIIT Startup · {company.dpiitCertificateNo}
        </span>
      </div>

      <div className={`mt-3 grid gap-3 ${compact ? 'grid-cols-2' : 'sm:grid-cols-3 lg:grid-cols-4'}`}>
        <div>
          <div className="text-[10px] font-semibold text-slate-400 uppercase">CIN (MCA)</div>
          <div className={`mt-0.5 font-mono font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {company.cin}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold text-slate-400 uppercase">PAN</div>
          <div className={`mt-0.5 font-mono font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {company.pan}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold text-slate-400 uppercase">TAN</div>
          <div className={`mt-0.5 font-mono font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {company.tan}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold text-slate-400 uppercase">
            Incorporated / Valid Upto
          </div>
          <div className={`mt-0.5 font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            {company.incorporationDate} · {company.dpiitValidUpto}
          </div>
        </div>

        <div className={compact ? 'col-span-2' : 'sm:col-span-2'}>
          <div className="text-[10px] font-semibold text-slate-400 uppercase">
            MSME / Udyam &amp; Unit Name
          </div>
          <div className={`mt-0.5 font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            {company.udyamClassification} · Unit: {company.unitName}
          </div>
        </div>

        <div className={compact ? 'col-span-2' : 'sm:col-span-2'}>
          <div className="text-[10px] font-semibold text-slate-400 uppercase">
            Industry &amp; Activity (NIC)
          </div>
          <div className={`mt-0.5 font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            {company.industrySector}
          </div>
        </div>

        <div className={compact ? 'col-span-2' : 'sm:col-span-2 lg:col-span-2'}>
          <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
            <MapPin className="h-3 w-3" />
            Registered / Official Address
          </div>
          <div className={`mt-0.5 font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            {company.officialAddress}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
            <Phone className="h-3 w-3" />
            Official Phone
          </div>
          <div className={`mt-0.5 font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            {company.officialPhone}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 uppercase">
            <Mail className="h-3 w-3" />
            Official Email
          </div>
          <div
            className={`mt-0.5 truncate font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
          >
            {company.officialEmail}
          </div>
        </div>
      </div>
    </div>
  );
}

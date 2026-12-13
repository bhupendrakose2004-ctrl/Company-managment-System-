import type { Metadata } from 'next';
import { AuthProvider } from '@/context/AuthContext';
import './globals.css';

export const metadata: Metadata = {
  title: 'Jay Kishan Technology Pvt. Ltd. · Employee Management & ID Verification',
  description:
    'Jay Kishan Technology Private Limited — Employee Management System with RBAC, Front & Back ID Card PDF Export, and Cryptographic QR Verification.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}

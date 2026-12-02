import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/features/auth/AuthContext';
import { DataStoreProvider } from '@/features/store/dataStore';

export const metadata: Metadata = {
  title: 'JalSetu — Odisha Lift Irrigation Platform',
  description: 'Intelligent, Satellite-Assisted Lift Irrigation Management, Pump Optimization & Water-Energy Audit Platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F6F8F4] text-[#17251D] antialiased">
        <AuthProvider>
          <DataStoreProvider>
            {children}
          </DataStoreProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

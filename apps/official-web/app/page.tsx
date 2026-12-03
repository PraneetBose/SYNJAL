'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { Droplets, ShieldCheck, Loader2 } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/login');
      } else if (!user.onboardingCompleted) {
        router.replace('/onboarding');
      } else {
        router.replace('/dashboard');
      }
    }
  }, [user, loading, router]);

  return (
    <div className="flex h-screen w-full flex-col items-center justify-center bg-[#F6F8F4]">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#123D2C] text-white shadow-lg">
          <Droplets className="h-8 w-8 text-[#DCEFE3]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">JalSetu</h1>
          <p className="text-sm text-[#718078]">Intelligent Lift Irrigation & Water-Energy Audit Platform</p>
          <p className="mt-1 text-xs font-medium text-[#23865A]">Government of Odisha • Department of Water Resources</p>
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-[#718078]">
          <Loader2 className="h-4 w-4 animate-spin text-[#23865A]" />
          <span>Verifying role authorization and onboarding state...</span>
        </div>
      </div>
    </div>
  );
}

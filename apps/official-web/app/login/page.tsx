'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { UserRole } from '@/../../shared/types';
import {
  Droplets,
  ShieldCheck,
  Smartphone,
  KeyRound,
  ArrowRight,
  AlertTriangle,
  Building2,
  CheckCircle2,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login, loginWithInviteCode } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>('officer');
  const [email, setEmail] = useState('officer.sambalpur@jalsetu.odisha.gov.in');
  const [password, setPassword] = useState('••••••••••••');
  const [inviteCode, setInviteCode] = useState('');
  const [activeTab, setActiveTab] = useState<'credentials' | 'invite'>('credentials');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    setErrorMsg('');
    if (role === 'admin') setEmail('admin@jalsetu.odisha.gov.in');
    else if (role === 'officer') setEmail('officer.sambalpur@jalsetu.odisha.gov.in');
    else if (role === 'operator') setEmail('operator.dhankauda@jalsetu.odisha.gov.in');
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    setTimeout(() => {
      login(selectedRole, email);
      router.push('/dashboard');
      setLoading(false);
    }, 400);
  };

  const handleInviteRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) {
      setErrorMsg('Please enter your official invitation code.');
      return;
    }

    const success = loginWithInviteCode(inviteCode);
    if (success) {
      // Must complete mandatory onboarding!
      router.push('/onboarding');
    } else {
      setErrorMsg('Invalid or expired invitation token. Try demo code "OFFICER2026" or "OPERATOR2026".');
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F6F8F4]">
      {/* Header */}
      <header className="border-b border-[#E3EAE5] bg-white px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#123D2C] text-white">
              <Droplets className="h-5 w-5 text-[#DCEFE3]" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-[#17251D]">JalSetu</span>
              <span className="ml-2 rounded-full bg-[#DCEFE3] px-2.5 py-0.5 text-xs font-semibold text-[#123D2C]">
                Official Portal
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#718078]">
            <span className="hidden sm:inline">Odisha Lift Irrigation Corporation (OLIC)</span>
            <div className="h-4 w-px bg-gray-200" />
            <span className="font-medium text-[#123D2C]">Govt. of Odisha</span>
          </div>
        </div>
      </header>

      {/* Main Login Card */}
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {/* Card */}
          <div className="overflow-hidden rounded-2xl border border-[#E3EAE5] bg-white shadow-xl">
            {/* Card Header Banner */}
            <div className="bg-[#123D2C] px-8 py-6 text-white">
              <h2 className="text-xl font-bold tracking-tight">Authority Authentication</h2>
              <p className="mt-1 text-xs text-[#DCEFE3]">
                Role-Governed Access for Irrigation Officers, Operators & Administrators
              </p>
            </div>

            {/* Tab selection */}
            <div className="grid grid-cols-2 border-b border-[#E3EAE5] bg-[#F1F8F4] text-center text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('credentials');
                  setErrorMsg('');
                }}
                className={`py-3 transition-colors ${
                  activeTab === 'credentials'
                    ? 'border-b-2 border-[#123D2C] bg-white text-[#123D2C]'
                    : 'text-[#718078] hover:text-[#17251D]'
                }`}
              >
                Official Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('invite');
                  setErrorMsg('');
                }}
                className={`py-3 transition-colors ${
                  activeTab === 'invite'
                    ? 'border-b-2 border-[#123D2C] bg-white text-[#123D2C]'
                    : 'text-[#718078] hover:text-[#17251D]'
                }`}
              >
                Redeem Invitation Code
              </button>
            </div>

            <div className="p-8">
              {activeTab === 'credentials' ? (
                <form onSubmit={handleLogin} className="space-y-5">
                  {/* Role Selector Pill */}
                  <div>
                    <label className="block text-xs font-semibold text-[#17251D] mb-1.5">
                      Select Authority Role
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleRoleChange('officer')}
                        className={`rounded-lg border px-2.5 py-2 text-center text-xs font-semibold transition ${
                          selectedRole === 'officer'
                            ? 'border-[#23865A] bg-[#DCEFE3] text-[#123D2C]'
                            : 'border-[#E3EAE5] bg-white text-[#718078] hover:bg-[#F6F8F4]'
                        }`}
                      >
                        Officer
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRoleChange('operator')}
                        className={`rounded-lg border px-2.5 py-2 text-center text-xs font-semibold transition ${
                          selectedRole === 'operator'
                            ? 'border-[#23865A] bg-[#DCEFE3] text-[#123D2C]'
                            : 'border-[#E3EAE5] bg-white text-[#718078] hover:bg-[#F6F8F4]'
                        }`}
                      >
                        Pump Operator
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRoleChange('admin')}
                        className={`rounded-lg border px-2.5 py-2 text-center text-xs font-semibold transition ${
                          selectedRole === 'admin'
                            ? 'border-[#23865A] bg-[#DCEFE3] text-[#123D2C]'
                            : 'border-[#E3EAE5] bg-white text-[#718078] hover:bg-[#F6F8F4]'
                        }`}
                      >
                        Super Admin
                      </button>
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-semibold text-[#17251D] mb-1.5">
                      Official Email / Service ID
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-lg border border-[#CBDAD0] bg-[#FDFEFE] px-3.5 py-2.5 text-sm text-[#17251D] focus:border-[#23865A] focus:outline-none focus:ring-1 focus:ring-[#23865A]"
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-[#17251D]">
                        Password
                      </label>
                      <a href="#" className="text-xs text-[#23865A] hover:underline">
                        Forgot?
                      </a>
                    </div>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-lg border border-[#CBDAD0] bg-[#FDFEFE] px-3.5 py-2.5 text-sm text-[#17251D] focus:border-[#23865A] focus:outline-none focus:ring-1 focus:ring-[#23865A]"
                    />
                  </div>

                  {errorMsg && (
                    <div className="flex items-center gap-2 rounded-lg bg-[#FDF2F2] p-3 text-xs text-[#D9534F]">
                      <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#123D2C] py-3 text-sm font-semibold text-white shadow transition hover:bg-[#1A533C] active:scale-[0.99] disabled:opacity-70"
                  >
                    <span>{loading ? 'Authenticating...' : 'Sign In to Official Dashboard'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleInviteRedeem} className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#17251D] mb-1.5">
                      Enter Official Invitation Code
                    </label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-3 h-4 w-4 text-[#718078]" />
                      <input
                        type="text"
                        placeholder="e.g. OFFICER2026 or JAL-OFF-7821"
                        value={inviteCode}
                        onChange={(e) => setInviteCode(e.target.value)}
                        className="w-full rounded-lg border border-[#CBDAD0] bg-[#FDFEFE] pl-9 pr-3.5 py-2.5 text-sm uppercase tracking-wider text-[#17251D] focus:border-[#23865A] focus:outline-none focus:ring-1 focus:ring-[#23865A]"
                      />
                    </div>
                    <p className="mt-1 text-xs text-[#718078]">
                      Issued by Super Admin to authorized engineers and pump operators.
                    </p>
                  </div>

                  {errorMsg && (
                    <div className="flex items-center gap-2 rounded-lg bg-[#FDF2F2] p-3 text-xs text-[#D9534F]">
                      <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="rounded-lg bg-[#F1F8F4] p-3 text-xs text-[#123D2C]">
                    <span className="font-semibold">Demo Activation Codes:</span>
                    <div className="mt-1 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setInviteCode('OFFICER2026')}
                        className="rounded border border-[#23865A] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#123D2C]"
                      >
                        OFFICER2026
                      </button>
                      <button
                        type="button"
                        onClick={() => setInviteCode('OPERATOR2026')}
                        className="rounded border border-[#23865A] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#123D2C]"
                      >
                        OPERATOR2026
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#23865A] py-3 text-sm font-semibold text-white shadow transition hover:bg-[#1A533C]"
                  >
                    <span>Activate Account & Start Onboarding</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}

              {/* Strict Notice for Farmers */}
              <div className="mt-8 rounded-xl border border-[#DCEFE3] bg-[#F1F8F4] p-3.5">
                <div className="flex items-start gap-2.5">
                  <Smartphone className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#23865A]" />
                  <div className="text-xs text-[#17251D]">
                    <span className="font-bold text-[#123D2C]">Are you a Farmer?</span>
                    <p className="mt-0.5 text-[#718078]">
                      Farmers must use the dedicated JalSetu Android or iOS mobile application. Web portal registration is restricted to official personnel.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer note */}
          <div className="mt-6 text-center text-xs text-[#718078]">
            <p>© 2026 Department of Water Resources, Government of Odisha.</p>
            <p className="mt-0.5">Secured by Role-Based Access Control & Supabase RLS.</p>
          </div>
        </div>
      </main>
    </div>
  );
}

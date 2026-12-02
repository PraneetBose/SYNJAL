'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { ODISHA_DISTRICTS, ODISHA_LIFT_SCHEMES } from '@/../../shared/constants/odisha';
import {
  Droplets,
  CheckCircle2,
  Shield,
  Building2,
  Lock,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  MapPin,
  Check,
} from 'lucide-react';

export default function OnboardingPage() {
  const router = useRouter();
  const { user, completeOnboarding } = useAuth();

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    designation: 'Assistant Executive Engineer (AEE)',
    email: user?.email || '',
    mobile: user?.mobile || '',
    password: '',
    confirmPassword: '',
    districtId: user?.assignedDistrictId || 'sambalpur',
    blockId: user?.assignedBlockId || 'dhankauda',
    selectedSchemes: user?.assignedSchemeIds || ['scheme_hirakud_01'],
    selectedPumps: user?.assignedPumpIds || ['pmp_hrk_01'],
    language: user?.language || 'en',
    safetyAgreement: false,
  });

  const [errorMsg, setErrorMsg] = useState('');

  // Persist step if user refreshed
  useEffect(() => {
    const savedStep = localStorage.getItem('jalsetu_onboarding_step');
    if (savedStep) {
      setStep(parseInt(savedStep, 10));
    }
  }, []);

  const handleStepChange = (newStep: number) => {
    setStep(newStep);
    localStorage.setItem('jalsetu_onboarding_step', newStep.toString());
  };

  const handleComplete = () => {
    completeOnboarding({
      fullName: formData.fullName,
      email: formData.email,
      mobile: formData.mobile,
      language: formData.language as any,
      assignedDistrictId: formData.districtId,
      assignedBlockId: formData.blockId,
      assignedSchemeIds: formData.selectedSchemes,
      assignedPumpIds: formData.selectedPumps,
    });
    localStorage.removeItem('jalsetu_onboarding_step');
    router.replace('/dashboard');
  };

  const role = user?.role || 'officer';

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8F4]">
      {/* Header */}
      <header className="border-b border-[#E3EAE5] bg-white px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#123D2C] text-white">
              <Droplets className="h-5 w-5 text-[#DCEFE3]" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#17251D]">JalSetu</span>
              <span className="ml-2 text-xs text-[#718078]">Official Onboarding Protocol</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#DCEFE3] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#123D2C]">
              Role: {role}
            </span>
          </div>
        </div>
      </header>

      {/* Main wizard container */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-10">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-xs font-semibold text-[#718078]">
            <span>Step {step} of 4</span>
            <span>
              {step === 1 && 'Credentials & Security'}
              {step === 2 && 'Jurisdiction & Official Profile'}
              {step === 3 && 'Scheme & Asset Assignment'}
              {step === 4 && 'Confirmation & Authorization'}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E3EAE5]">
            <div
              className="h-full bg-[#23865A] transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        {/* Wizard Card */}
        <div className="rounded-2xl border border-[#E3EAE5] bg-white p-8 shadow-lg">
          {/* STEP 1: Security & Credentials */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#17251D]">Set Up Secure Official Credentials</h2>
                <p className="mt-1 text-xs text-[#718078]">
                  Activate your Department of Water Resources account with a secure passphrase.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#17251D] mb-1">Full Name</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full rounded-lg border border-[#CBDAD0] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17251D] mb-1">Official Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full rounded-lg border border-[#CBDAD0] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#17251D] mb-1">Create Password</label>
                    <input
                      type="password"
                      placeholder="Minimum 8 characters"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full rounded-lg border border-[#CBDAD0] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#17251D] mb-1">Confirm Password</label>
                    <input
                      type="password"
                      placeholder="Re-enter password"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      className="w-full rounded-lg border border-[#CBDAD0] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  type="button"
                  onClick={() => handleStepChange(2)}
                  className="flex items-center gap-2 rounded-xl bg-[#123D2C] px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-[#1A533C]"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Designation & Contact */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#17251D]">Designation & Jurisdiction Details</h2>
                <p className="mt-1 text-xs text-[#718078]">
                  Define your official administrative jurisdiction within Odisha.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#17251D] mb-1">Official Designation</label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    className="w-full rounded-lg border border-[#CBDAD0] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#17251D] mb-1">Assigned District</label>
                    <select
                      value={formData.districtId}
                      onChange={(e) => setFormData({ ...formData, districtId: e.target.value })}
                      className="w-full rounded-lg border border-[#CBDAD0] px-3.5 py-2.5 text-sm"
                    >
                      {ODISHA_DISTRICTS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.odiaName})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#17251D] mb-1">Assigned Block</label>
                    <select
                      value={formData.blockId}
                      onChange={(e) => setFormData({ ...formData, blockId: e.target.value })}
                      className="w-full rounded-lg border border-[#CBDAD0] px-3.5 py-2.5 text-sm"
                    >
                      <option value="dhankauda">Dhankauda (ଧନକଉଡା)</option>
                      <option value="attabira">Attabira (ଅତାବିରା)</option>
                      <option value="banki">Banki (ବାଙ୍କୀ)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#17251D] mb-1">Mobile Contact</label>
                  <input
                    type="tel"
                    placeholder="10-digit official number"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    className="w-full rounded-lg border border-[#CBDAD0] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-between pt-4">
                <button
                  type="button"
                  onClick={() => handleStepChange(1)}
                  className="flex items-center gap-2 rounded-xl border border-[#CBDAD0] px-5 py-2.5 text-sm font-semibold text-[#17251D] hover:bg-gray-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStepChange(3)}
                  className="flex items-center gap-2 rounded-xl bg-[#123D2C] px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-[#1A533C]"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Scheme Assignment */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#17251D]">Confirm Assigned Schemes & Pumps</h2>
                <p className="mt-1 text-xs text-[#718078]">
                  Select the lift irrigation schemes under your supervisory jurisdiction.
                </p>
              </div>

              <div className="space-y-3">
                {ODISHA_LIFT_SCHEMES.map((scheme) => {
                  const isSelected = formData.selectedSchemes.includes(scheme.id);
                  return (
                    <div
                      key={scheme.id}
                      onClick={() => {
                        const updated = isSelected
                          ? formData.selectedSchemes.filter((id) => id !== scheme.id)
                          : [...formData.selectedSchemes, scheme.id];
                        setFormData({ ...formData, selectedSchemes: updated });
                      }}
                      className={`cursor-pointer rounded-xl border p-4 transition ${
                        isSelected
                          ? 'border-[#23865A] bg-[#F1F8F4]'
                          : 'border-[#E3EAE5] bg-white hover:bg-[#F6F8F4]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-[#17251D]">{scheme.name}</span>
                            <span className="rounded bg-[#DCEFE3] px-2 py-0.5 text-[11px] font-mono font-bold text-[#123D2C]">
                              {scheme.code}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#718078]">
                            Source: {scheme.sourceRiverCanal} • Capacity: {scheme.dischargeCapacityLps} L/s ({scheme.installedCapacityKw} kW)
                          </p>
                        </div>
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                            isSelected
                              ? 'border-[#23865A] bg-[#23865A] text-white'
                              : 'border-[#CBDAD0]'
                          }`}
                        >
                          {isSelected && <Check className="h-4 w-4" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17251D] mb-1">Language Preference</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="radio"
                      name="lang"
                      checked={formData.language === 'en'}
                      onChange={() => setFormData({ ...formData, language: 'en' })}
                      className="text-[#23865A]"
                    />
                    <span>English (Official)</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="radio"
                      name="lang"
                      checked={formData.language === 'or'}
                      onChange={() => setFormData({ ...formData, language: 'or' })}
                      className="text-[#23865A]"
                    />
                    <span>ଓଡ଼ିଆ (Odia)</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-between pt-4">
                <button
                  type="button"
                  onClick={() => handleStepChange(2)}
                  className="flex items-center gap-2 rounded-xl border border-[#CBDAD0] px-5 py-2.5 text-sm font-semibold text-[#17251D] hover:bg-gray-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStepChange(4)}
                  className="flex items-center gap-2 rounded-xl bg-[#123D2C] px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-[#1A533C]"
                >
                  <span>Continue to Review</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Review & Finalize */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#17251D]">Review & Finalize Account Activation</h2>
                <p className="mt-1 text-xs text-[#718078]">
                  Please verify your credentials and statutory jurisdiction before proceeding.
                </p>
              </div>

              <div className="rounded-xl border border-[#E3EAE5] bg-[#F1F8F4] p-5 space-y-3 text-xs">
                <div className="flex justify-between border-b border-[#DCEFE3] pb-2">
                  <span className="text-[#718078]">Official Name:</span>
                  <span className="font-semibold text-[#17251D]">{formData.fullName || 'Official User'}</span>
                </div>
                <div className="flex justify-between border-b border-[#DCEFE3] pb-2">
                  <span className="text-[#718078]">Official Email:</span>
                  <span className="font-semibold text-[#17251D]">{formData.email}</span>
                </div>
                <div className="flex justify-between border-b border-[#DCEFE3] pb-2">
                  <span className="text-[#718078]">Designation:</span>
                  <span className="font-semibold text-[#17251D]">{formData.designation}</span>
                </div>
                <div className="flex justify-between border-b border-[#DCEFE3] pb-2">
                  <span className="text-[#718078]">Jurisdiction:</span>
                  <span className="font-semibold text-[#17251D]">
                    District: {formData.districtId} • Block: {formData.blockId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#718078]">Assigned Schemes:</span>
                  <span className="font-semibold text-[#123D2C]">
                    {formData.selectedSchemes.length} Scheme(s) Confirmed
                  </span>
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-lg border border-[#E3EAE5] p-3 text-xs text-[#17251D]">
                <input
                  type="checkbox"
                  checked={formData.safetyAgreement}
                  onChange={(e) => setFormData({ ...formData, safetyAgreement: e.target.checked })}
                  className="mt-0.5 rounded text-[#23865A]"
                />
                <span>
                  I solemnly confirm that all operational approvals, schedule validations, and safety checks will comply with Odisha Lift Irrigation Corporation operational guidelines and cybersecurity standards.
                </span>
              </label>

              <div className="flex justify-between pt-4">
                <button
                  type="button"
                  onClick={() => handleStepChange(3)}
                  className="flex items-center gap-2 rounded-xl border border-[#CBDAD0] px-5 py-2.5 text-sm font-semibold text-[#17251D] hover:bg-gray-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  disabled={!formData.safetyAgreement}
                  onClick={handleComplete}
                  className="flex items-center gap-2 rounded-xl bg-[#23865A] px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-[#1A533C] disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Complete Onboarding & Enter Dashboard</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

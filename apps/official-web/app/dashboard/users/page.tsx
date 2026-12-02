'use client';

import React, { useState } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { useDataStore } from '@/features/store/dataStore';
import { ODISHA_DISTRICTS, ODISHA_LIFT_SCHEMES } from '@/../../shared/constants/odisha';
import { UserRole } from '@/../../shared/types';
import {
  UserCog,
  UserPlus,
  KeyRound,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Mail,
  Copy,
  Clock,
} from 'lucide-react';

interface InvitedUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  designation: string;
  assignedDistrictId: string;
  assignedSchemeId: string;
  invitationCode: string;
  status: 'pending_activation' | 'active';
  createdAt: string;
}

export default function UsersPage() {
  const { user } = useAuth();
  const { auditLogs } = useDataStore();

  const [usersList, setUsersList] = useState<InvitedUser[]>([
    {
      id: 'inv_001',
      fullName: 'Er. Soumya Ranjan Das',
      email: 'officer.sambalpur@jalsetu.odisha.gov.in',
      role: 'officer',
      designation: 'Assistant Executive Engineer',
      assignedDistrictId: 'sambalpur',
      assignedSchemeId: 'scheme_hirakud_01',
      invitationCode: 'OFFICER2026',
      status: 'active',
      createdAt: '2026-08-01T10:00:00Z',
    },
    {
      id: 'inv_002',
      fullName: 'Jagannath Behera',
      email: 'operator.dhankauda@jalsetu.odisha.gov.in',
      role: 'operator',
      designation: 'Head Pump Operator',
      assignedDistrictId: 'sambalpur',
      assignedSchemeId: 'scheme_hirakud_01',
      invitationCode: 'OPERATOR2026',
      status: 'active',
      createdAt: '2026-08-01T10:30:00Z',
    },
  ]);

  const [modalOpen, setModalOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState('');

  // Form state
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<UserRole>('officer');
  const [formDesignation, setFormDesignation] = useState('Assistant Executive Engineer');
  const [formDistrict, setFormDistrict] = useState('sambalpur');
  const [formScheme, setFormScheme] = useState('scheme_hirakud_01');

  const handleCreateInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim()) return;

    const code = `JAL-${formRole === 'officer' ? 'OFF' : 'OP'}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newUser: InvitedUser = {
      id: `inv_${Date.now()}`,
      fullName: formName,
      email: formEmail,
      role: formRole,
      designation: formDesignation,
      assignedDistrictId: formDistrict,
      assignedSchemeId: formScheme,
      invitationCode: code,
      status: 'pending_activation',
      createdAt: new Date().toISOString(),
    };

    setUsersList((prev) => [newUser, ...prev]);
    setModalOpen(false);
    setSuccessBanner(`Secure invitation generated for ${formEmail}. Code: ${code}`);

    // Reset form
    setFormName('');
    setFormEmail('');
    setTimeout(() => setSuccessBanner(''), 6000);
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  if (user?.role !== 'admin') {
    return (
      <div className="rounded-2xl border border-[#CBDAD0] bg-white p-8 text-center text-xs text-[#718078]">
        <ShieldCheck className="mx-auto h-8 w-8 text-[#CBDAD0] mb-2" />
        <h2 className="font-bold text-sm text-[#17251D]">Super Administrator Privilege Required</h2>
        <p className="mt-1">
          Authority creation, role assignments, and scheme permissions are restricted to Super Administrators.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">
            Official User Management & Access Control
          </h1>
          <p className="text-xs text-[#718078]">
            Super Admin Portal • Issue official invitations, assign scheme jurisdictions & audit administrative actions
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-1.5 rounded-xl bg-[#123D2C] px-4 py-2.5 text-xs font-semibold text-white shadow hover:bg-[#1A533C]"
        >
          <UserPlus className="h-4 w-4" />
          <span>Invite Official / Operator</span>
        </button>
      </div>

      {successBanner && (
        <div className="flex items-center gap-2 rounded-xl bg-[#DCEFE3] p-4 text-xs font-semibold text-[#123D2C]">
          <CheckCircle2 className="h-4 w-4 text-[#23865A] flex-shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-[#17251D]">Authorized Official Accounts</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3EAE5] text-[#718078]">
                <th className="py-2.5 font-semibold">Official Name</th>
                <th className="py-2.5 font-semibold">Email</th>
                <th className="py-2.5 font-semibold">Role</th>
                <th className="py-2.5 font-semibold">Designation</th>
                <th className="py-2.5 font-semibold">Assigned Scheme</th>
                <th className="py-2.5 font-semibold">Activation Code</th>
                <th className="py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3EAE5]">
              {usersList.map((u) => (
                <tr key={u.id} className="hover:bg-[#F6F8F4]">
                  <td className="py-3 font-semibold text-[#17251D]">{u.fullName}</td>
                  <td className="py-3 text-[#718078]">{u.email}</td>
                  <td className="py-3">
                    <span className="rounded bg-[#DCEFE3] px-2 py-0.5 text-[10px] font-bold uppercase text-[#123D2C]">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 text-[#718078]">{u.designation}</td>
                  <td className="py-3 font-mono text-[#123D2C]">{u.assignedSchemeId}</td>
                  <td className="py-3">
                    <button
                      onClick={() => handleCopy(u.invitationCode)}
                      className="flex items-center gap-1 font-mono text-[11px] font-bold text-[#23865A] hover:underline"
                    >
                      <span>{u.invitationCode}</span>
                      <Copy className="h-3 w-3" />
                      {copiedCode === u.invitationCode && <span className="text-[10px] text-[#123D2C]">(Copied)</span>}
                    </button>
                  </td>
                  <td className="py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        u.status === 'active'
                          ? 'bg-[#DCEFE3] text-[#123D2C]'
                          : 'bg-[#FEF3C7] text-[#D97706]'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Trail Section */}
      <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-[#17251D]">System Statutory Audit Trail</h2>
        <div className="space-y-2 text-xs">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-3 text-[#718078]"
            >
              <div>
                <span className="font-bold text-[#17251D]">{log.action}</span>
                <span className="ml-2 font-mono text-[11px] text-[#123D2C]">
                  Target: {log.targetEntity} ({log.targetId})
                </span>
                <p className="mt-0.5 text-[11px]">
                  Actor: <strong>{log.actorName}</strong> ({log.actorRole.toUpperCase()})
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#718078] mt-1 sm:mt-0">
                {new Date(log.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Invitation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-3">
              <h3 className="font-bold text-base text-[#17251D]">Generate Official Invitation</h3>
              <span className="text-xs text-[#718078]">Govt. of Odisha</span>
            </div>

            <form onSubmit={handleCreateInvite} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#17251D] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Er. Pradeep Kumar Jena"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-lg border border-[#CBDAD0] p-2.5 text-xs text-[#17251D]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#17251D] mb-1">Official Email</label>
                <input
                  type="email"
                  required
                  placeholder="name@jalsetu.odisha.gov.in"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#CBDAD0] p-2.5 text-xs text-[#17251D]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#17251D] mb-1">Role</label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-[#CBDAD0] p-2.5 text-xs"
                  >
                    <option value="officer">Irrigation Officer</option>
                    <option value="operator">Pump Operator</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#17251D] mb-1">District</label>
                  <select
                    value={formDistrict}
                    onChange={(e) => setFormDistrict(e.target.value)}
                    className="w-full rounded-lg border border-[#CBDAD0] p-2.5 text-xs"
                  >
                    {ODISHA_DISTRICTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#17251D] mb-1">Assigned Lift Scheme</label>
                <select
                  value={formScheme}
                  onChange={(e) => setFormScheme(e.target.value)}
                  className="w-full rounded-lg border border-[#CBDAD0] p-2.5 text-xs"
                >
                  {ODISHA_LIFT_SCHEMES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#CBDAD0] px-4 py-2 font-semibold text-[#17251D] hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#123D2C] px-5 py-2 font-semibold text-white shadow hover:bg-[#1A533C]"
                >
                  Create & Issue Token
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { useDataStore } from '@/features/store/dataStore';
import { VerificationStatus } from '@/../../shared/types';
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertCircle,
  MapPin,
  ExternalLink,
  ShieldCheck,
  FileText,
} from 'lucide-react';

export default function FarmersPage() {
  const { user } = useAuth();
  const { farmers, farms, crops, requests, updateFarmerVerification } = useDataStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [selectedFarmerId, setSelectedFarmerId] = useState<string | null>(null);
  const [verificationNotes, setVerificationNotes] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Filtered farmers
  const filteredFarmers = farmers.filter((f) => {
    const matchesSearch =
      f.farmerId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.village.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.mobile.includes(searchQuery);

    const matchesStatus = statusFilter === 'all' || f.verificationStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const selectedFarmer = farmers.find((f) => f.farmerId === selectedFarmerId);
  const farmerFarms = farms.filter((farm) => farm.farmerId === selectedFarmerId);
  const farmerCrops = crops.filter((crop) => crop.farmerId === selectedFarmerId);
  const farmerRequests = requests.filter((r) => r.farmerId === selectedFarmerId);

  const handleVerify = (status: VerificationStatus) => {
    if (!selectedFarmerId) return;
    const notes = verificationNotes.trim() || `Status updated to ${status} by ${user?.fullName || 'Officer'}`;
    updateFarmerVerification(selectedFarmerId, status, notes, user?.fullName || 'Er. Soumya Ranjan Das');
    setActionSuccess(`Farmer ${selectedFarmerId} successfully updated to ${status.toUpperCase()}`);
    setVerificationNotes('');
    setTimeout(() => setActionSuccess(''), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">Farmer Registry & KYC</h1>
          <p className="text-xs text-[#718078]">
            Statewide database of lift irrigation beneficiaries • Search by unique Farmer ID
          </p>
        </div>

        {actionSuccess && (
          <div className="flex items-center gap-2 rounded-xl bg-[#DCEFE3] px-4 py-2 text-xs font-semibold text-[#123D2C]">
            <CheckCircle2 className="h-4 w-4 text-[#23865A]" />
            <span>{actionSuccess}</span>
          </div>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E3EAE5] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#718078]" />
          <input
            type="text"
            placeholder="Search by Farmer ID (e.g. JAL-OD-000001), name, mobile, or village..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-[#CBDAD0] bg-[#FDFEFE] pl-9 pr-4 py-2 text-xs text-[#17251D] focus:border-[#23865A] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#718078]">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="rounded-xl border border-[#CBDAD0] bg-white px-3 py-2 text-xs text-[#17251D] focus:border-[#23865A] focus:outline-none"
          >
            <option value="all">All Beneficiaries</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending Verification</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      {/* Main Grid: List on Left, Detail Modal / Drawer on Right */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Table of Farmers */}
        <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3EAE5] text-[#718078]">
                  <th className="py-2.5 font-semibold">Farmer ID</th>
                  <th className="py-2.5 font-semibold">Beneficiary Name</th>
                  <th className="py-2.5 font-semibold">Location</th>
                  <th className="py-2.5 font-semibold">Contact</th>
                  <th className="py-2.5 font-semibold">KYC Status</th>
                  <th className="py-2.5 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAE5]">
                {filteredFarmers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#718078]">
                      No farmers found matching the search criteria.
                    </td>
                  </tr>
                ) : (
                  filteredFarmers.map((f) => (
                    <tr
                      key={f.farmerId}
                      onClick={() => setSelectedFarmerId(f.farmerId)}
                      className={`cursor-pointer transition hover:bg-[#F6F8F4] ${
                        selectedFarmerId === f.farmerId ? 'bg-[#F1F8F4]' : ''
                      }`}
                    >
                      <td className="py-3 font-mono font-bold text-[#123D2C]">{f.farmerId}</td>
                      <td className="py-3 font-medium text-[#17251D]">{f.fullName}</td>
                      <td className="py-3 text-[#718078]">
                        {f.village}, {f.blockName}
                      </td>
                      <td className="py-3 font-mono text-[#718078]">+91 {f.mobile}</td>
                      <td className="py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            f.verificationStatus === 'verified'
                              ? 'bg-[#DCEFE3] text-[#123D2C]'
                              : f.verificationStatus === 'pending'
                              ? 'bg-[#FEF3C7] text-[#D97706]'
                              : 'bg-[#FDF2F2] text-[#D9534F]'
                          }`}
                        >
                          {f.verificationStatus}
                        </span>
                      </td>
                      <td className="py-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFarmerId(f.farmerId);
                          }}
                          className="font-semibold text-[#23865A] hover:underline"
                        >
                          Inspect & Verify
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail Panel */}
        <div className="space-y-4">
          {selectedFarmer ? (
            <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-3">
                <div>
                  <h3 className="font-bold text-sm text-[#17251D]">{selectedFarmer.fullName}</h3>
                  <span className="font-mono text-xs font-semibold text-[#123D2C]">
                    {selectedFarmer.farmerId}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    selectedFarmer.verificationStatus === 'verified'
                      ? 'bg-[#DCEFE3] text-[#123D2C]'
                      : 'bg-[#FEF3C7] text-[#D97706]'
                  }`}
                >
                  {selectedFarmer.verificationStatus}
                </span>
              </div>

              {/* Personal Details */}
              <div className="space-y-2">
                <p className="text-[#718078]">
                  Address: <strong className="text-[#17251D]">{selectedFarmer.address}</strong>
                </p>
                <p className="text-[#718078]">
                  Jurisdiction:{' '}
                  <strong className="text-[#17251D]">
                    {selectedFarmer.village}, GP: {selectedFarmer.gramPanchayat}, Block: {selectedFarmer.blockName}, Dist: {selectedFarmer.districtName}
                  </strong>
                </p>
                <p className="text-[#718078]">
                  Associated Scheme:{' '}
                  <strong className="text-[#123D2C]">{selectedFarmer.associatedSchemeId}</strong>
                </p>
                {selectedFarmer.verificationNotes && (
                  <p className="rounded-lg bg-[#F6F8F4] p-2 text-[#718078]">
                    Verification Notes: <em>{selectedFarmer.verificationNotes}</em>
                  </p>
                )}
              </div>

              {/* Registered Farms & Plots */}
              <div className="border-t border-[#E3EAE5] pt-3">
                <h4 className="font-bold text-[#17251D] mb-2">Registered Farms & Plots</h4>
                {farmerFarms.length === 0 ? (
                  <p className="text-[#718078]">No farm boundary registered yet.</p>
                ) : (
                  farmerFarms.map((farm) => (
                    <div key={farm.id} className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-2.5 mb-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#17251D]">{farm.name}</span>
                        <span className="font-mono">{farm.totalAreaAcres} Acres</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-[#718078]">
                        <MapPin className="h-3 w-3 text-[#23865A]" />
                        <span>
                          Lat: {farm.coordinates.latitude.toFixed(4)}, Long: {farm.coordinates.longitude.toFixed(4)}
                        </span>
                      </div>
                      <div className="mt-2 space-y-1">
                        {farm.plots.map((p) => (
                          <div key={p.id} className="flex justify-between text-[11px] text-[#718078]">
                            <span>{p.plotNumber} ({p.soilType})</span>
                            <span>{p.areaAcres} Acres</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Officer Verification Action Form */}
              <div className="border-t border-[#E3EAE5] pt-3 space-y-3">
                <h4 className="font-bold text-[#17251D]">Officer Verification Action</h4>
                <div>
                  <label className="block text-[11px] text-[#718078] mb-1">
                    Inspection Notes / LR Record Number
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Enter verification remarks or land record reference..."
                    value={verificationNotes}
                    onChange={(e) => setVerificationNotes(e.target.value)}
                    className="w-full rounded-lg border border-[#CBDAD0] p-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleVerify('verified')}
                    className="flex items-center justify-center gap-1 rounded-xl bg-[#23865A] py-2 font-semibold text-white shadow hover:bg-[#1A533C]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approve KYC</span>
                  </button>
                  <button
                    onClick={() => handleVerify('rejected')}
                    className="flex items-center justify-center gap-1 rounded-xl border border-[#D9534F] py-2 font-semibold text-[#D9534F] hover:bg-[#FDF2F2]"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#CBDAD0] bg-white p-8 text-center text-xs text-[#718078]">
              <Users className="mx-auto h-8 w-8 text-[#CBDAD0] mb-2" />
              <p>Select a beneficiary from the registry to inspect plots, crop records, and perform officer KYC verification.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

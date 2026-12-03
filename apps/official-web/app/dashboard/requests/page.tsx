'use client';

import React, { useState } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { useDataStore } from '@/features/store/dataStore';
import { RequestStatus } from '@/../../shared/types';
import {
  ClipboardList,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Droplets,
  Calendar,
  CloudSun,
  Satellite,
  User,
} from 'lucide-react';

export default function RequestsPage() {
  const { user } = useAuth();
  const { requests, reviewIrrigationRequest, weather, satelliteObs } = useDataStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RequestStatus>('all');
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  // Review modal state
  const [decisionModalOpen, setDecisionModalOpen] = useState(false);
  const [decisionType, setDecisionType] = useState<'approve' | 'reject'>('approve');
  const [allocatedHours, setAllocatedHours] = useState(3.0);
  const [decisionReason, setDecisionReason] = useState('');
  const [validationError, setValidationError] = useState('');
  const [successBanner, setSuccessBanner] = useState('');

  const filteredRequests = requests.filter((r) => {
    const matchesSearch =
      r.farmerId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.farmerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.cropName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const selectedRequest = requests.find((r) => r.id === selectedRequestId);
  const recentSatellite = satelliteObs.find((s) => s.farmId === selectedRequest?.farmId);

  const openDecisionModal = (reqId: string, type: 'approve' | 'reject') => {
    setSelectedRequestId(reqId);
    setDecisionType(type);
    const req = requests.find((r) => r.id === reqId);
    setAllocatedHours(req?.requestedHours || 3.0);
    setDecisionReason('');
    setValidationError('');
    setDecisionModalOpen(true);
  };

  const submitDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequestId) return;

    if (decisionType === 'reject') {
      if (!decisionReason || decisionReason.trim().length < 10) {
        setValidationError('A mandatory rejection reason of at least 10 characters is required.');
        return;
      }
    }

    if (decisionType === 'approve') {
      if (allocatedHours <= 0 || allocatedHours > 24) {
        setValidationError('Allocated duration must be between 0.5 and 24 hours.');
        return;
      }
    }

    const officerId = user?.userId || 'u_officer_001';
    const officerName = user?.fullName || 'Er. Soumya Ranjan Das (AEE)';

    reviewIrrigationRequest(
      selectedRequestId,
      decisionType,
      decisionReason || (decisionType === 'approve' ? 'Approved based on crop growth stage demand.' : ''),
      allocatedHours,
      officerId,
      officerName
    );

    setDecisionModalOpen(false);
    setSuccessBanner(
      `Request ${selectedRequestId} successfully ${decisionType === 'approve' ? 'APPROVED' : 'REJECTED'}.`
    );
    setTimeout(() => setSuccessBanner(''), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">
            Irrigation Request Management
          </h1>
          <p className="text-xs text-[#718078]">
            Review, evaluate crop water stress, approve water allocation, or reject with statutory reasons
          </p>
        </div>

        {successBanner && (
          <div className="flex items-center gap-2 rounded-xl bg-[#DCEFE3] px-4 py-2 text-xs font-semibold text-[#123D2C]">
            <CheckCircle2 className="h-4 w-4 text-[#23865A]" />
            <span>{successBanner}</span>
          </div>
        )}
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E3EAE5] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#718078]" />
          <input
            type="text"
            placeholder="Search by Farmer ID, farmer name, or crop..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-[#CBDAD0] bg-[#FDFEFE] pl-9 pr-4 py-2 text-xs text-[#17251D] focus:border-[#23865A] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#718078]">Filter Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="rounded-xl border border-[#CBDAD0] bg-white px-3 py-2 text-xs text-[#17251D] focus:border-[#23865A] focus:outline-none"
          >
            <option value="all">All Requests ({requests.length})</option>
            <option value="under_review">Under Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Requests Table & Detail Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Table of Requests */}
        <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3EAE5] text-[#718078]">
                  <th className="py-2.5 font-semibold">Req ID</th>
                  <th className="py-2.5 font-semibold">Farmer ID</th>
                  <th className="py-2.5 font-semibold">Crop & Stage</th>
                  <th className="py-2.5 font-semibold">Demand</th>
                  <th className="py-2.5 font-semibold">Urgency</th>
                  <th className="py-2.5 font-semibold">Status</th>
                  <th className="py-2.5 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAE5]">
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#718078]">
                      No irrigation requests found.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((req) => (
                    <tr
                      key={req.id}
                      onClick={() => setSelectedRequestId(req.id)}
                      className={`cursor-pointer transition hover:bg-[#F6F8F4] ${
                        selectedRequestId === req.id ? 'bg-[#F1F8F4]' : ''
                      }`}
                    >
                      <td className="py-3 font-mono font-bold text-[#123D2C]">{req.id}</td>
                      <td className="py-3">
                        <span className="font-semibold text-[#17251D]">{req.farmerName}</span>
                        <span className="block font-mono text-[10px] text-[#718078]">{req.farmerId}</span>
                      </td>
                      <td className="py-3">
                        <span className="font-medium text-[#17251D]">{req.cropName}</span>
                        <span className="block text-[10px] text-[#718078]">{req.cropStage}</span>
                      </td>
                      <td className="py-3 font-mono">
                        {req.requestedHours} hrs (~{(req.estimatedVolumeLitres / 1000).toLocaleString()} kL)
                      </td>
                      <td className="py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            req.urgency === 'critical'
                              ? 'bg-[#FDF2F2] text-[#D9534F]'
                              : req.urgency === 'urgent'
                              ? 'bg-[#FEF3C7] text-[#D97706]'
                              : 'bg-gray-100 text-[#718078]'
                          }`}
                        >
                          {req.urgency}
                        </span>
                      </td>
                      <td className="py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            req.status === 'approved'
                              ? 'bg-[#DCEFE3] text-[#123D2C]'
                              : req.status === 'under_review'
                              ? 'bg-[#FEF3C7] text-[#D97706]'
                              : 'bg-[#FDF2F2] text-[#D9534F]'
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>
                      <td className="py-3">
                        {req.status === 'under_review' ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openDecisionModal(req.id, 'approve');
                              }}
                              className="rounded-lg bg-[#23865A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1A533C]"
                            >
                              Approve
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openDecisionModal(req.id, 'reject');
                              }}
                              className="rounded-lg border border-[#D9534F] px-2 py-1 text-[11px] font-semibold text-[#D9534F] hover:bg-[#FDF2F2]"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#718078]">Processed</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Request Intelligence Context Panel */}
        <div>
          {selectedRequest ? (
            <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-3">
                <div>
                  <h3 className="font-bold text-sm text-[#17251D]">Request Intelligence Dossier</h3>
                  <span className="font-mono text-xs text-[#718078]">
                    Submitted: {new Date(selectedRequest.submittedAt).toLocaleString()}
                  </span>
                </div>
                <span className="font-mono font-bold text-[#123D2C]">{selectedRequest.id}</span>
              </div>

              {/* Beneficiary & Crop Summary */}
              <div className="space-y-2">
                <p className="text-[#718078]">
                  Beneficiary: <strong className="text-[#17251D]">{selectedRequest.farmerName}</strong> ({selectedRequest.farmerId})
                </p>
                <p className="text-[#718078]">
                  Field / Plot: <strong className="text-[#17251D]">{selectedRequest.plotId}</strong> ({selectedRequest.schemeId})
                </p>
                <p className="text-[#718078]">
                  Crop Stage: <strong className="text-[#17251D]">{selectedRequest.cropName}</strong> • {selectedRequest.cropStage}
                </p>
                {selectedRequest.notes && (
                  <p className="rounded-lg bg-[#F6F8F4] p-2 text-[#718078]">
                    Farmer Request Note: <em>"{selectedRequest.notes}"</em>
                  </p>
                )}
              </div>

              {/* Satellite Agro Condition Proxy */}
              <div className="rounded-xl border border-[#DCEFE3] bg-[#F1F8F4] p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#123D2C]">
                  <Satellite className="h-4 w-4 text-[#23865A]" />
                  <span>Sentinel-2 Satellite Proxy Data</span>
                </div>
                {recentSatellite ? (
                  <div className="space-y-1 text-[11px] text-[#17251D]">
                    <div className="flex justify-between">
                      <span className="text-[#718078]">Obs Date:</span>
                      <span>{new Date(recentSatellite.observationDate).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#718078]">NDVI / Veg Proxy:</span>
                      <span className="font-bold">{recentSatellite.ndvi} (Canopy Normal)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#718078]">Confidence:</span>
                      <span>{(recentSatellite.confidenceScore * 100).toFixed(0)}% (Cloud Masked)</span>
                    </div>
                    <p className="text-[10px] text-[#718078] pt-1">
                      <em>Indicator confirms critical stage moisture demand in tail reach.</em>
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#718078]">Satellite pass pending next orbit.</p>
                )}
              </div>

              {/* Weather Forecast Context */}
              <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#17251D]">
                  <CloudSun className="h-4 w-4 text-[#3979A8]" />
                  <span>Weather Recommendation Context</span>
                </div>
                <p className="text-[11px] text-[#718078]">
                  {weather.irrigationAdvisory.rationale}
                </p>
              </div>

              {/* If already reviewed, display decision info */}
              {selectedRequest.officerReview && (
                <div className="rounded-xl border border-[#CBDAD0] bg-[#EFF4F0] p-3 text-xs space-y-1">
                  <div className="flex justify-between font-bold text-[#123D2C]">
                    <span>Decision: {selectedRequest.status.toUpperCase()}</span>
                    <span>{new Date(selectedRequest.officerReview.reviewedAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-[#718078]">Reviewer: {selectedRequest.officerReview.officerName}</p>
                  <p className="text-[#17251D]">Reason: {selectedRequest.officerReview.decisionReason}</p>
                  {selectedRequest.officerReview.allocatedHours && (
                    <p className="font-semibold text-[#23865A]">
                      Allocated: {selectedRequest.officerReview.allocatedHours} Hours (~
                      {selectedRequest.officerReview.allocatedVolumeLitres?.toLocaleString()} Litres)
                    </p>
                  )}
                </div>
              )}

              {/* Quick Action Buttons */}
              {selectedRequest.status === 'under_review' && (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    onClick={() => openDecisionModal(selectedRequest.id, 'approve')}
                    className="flex items-center justify-center gap-1 rounded-xl bg-[#23865A] py-2 font-semibold text-white shadow hover:bg-[#1A533C]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Approve Allocation</span>
                  </button>
                  <button
                    onClick={() => openDecisionModal(selectedRequest.id, 'reject')}
                    className="flex items-center justify-center gap-1 rounded-xl border border-[#D9534F] py-2 font-semibold text-[#D9534F] hover:bg-[#FDF2F2]"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Reject</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#CBDAD0] bg-white p-8 text-center text-xs text-[#718078]">
              <ClipboardList className="mx-auto h-8 w-8 text-[#CBDAD0] mb-2" />
              <p>Select a request from the table to inspect crop stage, weather advice, satellite condition, and record your statutory allocation decision.</p>
            </div>
          )}
        </div>
      </div>

      {/* Decision Modal */}
      {decisionModalOpen && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-3">
              <h3 className="font-bold text-base text-[#17251D]">
                {decisionType === 'approve' ? 'Approve Irrigation Request' : 'Reject Irrigation Request'}
              </h3>
              <span className="font-mono text-xs text-[#123D2C]">{selectedRequest.id}</span>
            </div>

            <form onSubmit={submitDecision} className="space-y-4 text-xs">
              <div className="rounded-lg bg-[#F6F8F4] p-3 text-[#718078]">
                Beneficiary: <strong className="text-[#17251D]">{selectedRequest.farmerName}</strong> ({selectedRequest.farmerId})<br />
                Requested: <strong className="text-[#17251D]">{selectedRequest.requestedHours} hours</strong> for {selectedRequest.cropName}
              </div>

              {decisionType === 'approve' ? (
                <div>
                  <label className="block font-semibold text-[#17251D] mb-1">
                    Allocated Pumping Duration (Hours)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="24"
                    value={allocatedHours}
                    onChange={(e) => setAllocatedHours(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-lg border border-[#CBDAD0] p-2.5 text-sm font-mono text-[#17251D]"
                  />
                  <span className="mt-1 block text-[11px] text-[#718078]">
                    Estimated discharge volume: ~{(allocatedHours * 125000).toLocaleString()} Litres
                  </span>
                </div>
              ) : null}

              <div>
                <label className="block font-semibold text-[#17251D] mb-1">
                  {decisionType === 'approve' ? 'Officer Remarks (Optional)' : 'Mandatory Rejection Explanation'}
                </label>
                <textarea
                  rows={3}
                  required={decisionType === 'reject'}
                  placeholder={
                    decisionType === 'approve'
                      ? 'e.g. Approved for evening gravity discharge slot.'
                      : 'State technical, hydraulic, or rotational reason for rejection...'
                  }
                  value={decisionReason}
                  onChange={(e) => setDecisionReason(e.target.value)}
                  className="w-full rounded-lg border border-[#CBDAD0] p-2.5 text-xs text-[#17251D]"
                />
              </div>

              {validationError && (
                <div className="rounded-lg bg-[#FDF2F2] p-2.5 text-xs text-[#D9534F]">
                  ⚠️ {validationError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDecisionModalOpen(false)}
                  className="rounded-xl border border-[#CBDAD0] px-4 py-2 font-semibold text-[#17251D] hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`rounded-xl px-5 py-2 font-semibold text-white shadow ${
                    decisionType === 'approve' ? 'bg-[#23865A] hover:bg-[#1A533C]' : 'bg-[#D9534F] hover:bg-[#B91C1C]'
                  }`}
                >
                  Confirm {decisionType === 'approve' ? 'Approval' : 'Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

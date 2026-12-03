'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  FarmerProfile,
  Farm,
  FarmCropRecord,
  IrrigationRequest,
  PumpSchedule,
  PumpTelemetry,
  PumpHealthReport,
  SatelliteObservation,
  WeatherDataPayload,
  CycloneAlert,
  WaterEnergyAudit,
  SchemeHealthScore,
  NotificationItem,
  AuditLogEntry,
  VerificationStatus,
} from '@/../../shared/types';
import {
  INITIAL_FARMERS,
  INITIAL_FARMS,
  INITIAL_CROPS,
  INITIAL_REQUESTS,
  INITIAL_PUMP_TELEMETRY,
  INITIAL_PUMP_HEALTH,
  INITIAL_SATELLITE_OBSERVATIONS,
  INITIAL_WEATHER,
  INITIAL_CYCLONE_ALERT,
  INITIAL_WATER_ENERGY_AUDITS,
  INITIAL_SCHEME_HEALTH_SCORES,
  INITIAL_NOTIFICATIONS,
} from '@/../../shared/data/seedData';
import { ODISHA_LIFT_SCHEMES, LiftSchemeConfig } from '@/../../shared/constants/odisha';

interface DataStoreContextType {
  schemes: LiftSchemeConfig[];
  farmers: FarmerProfile[];
  farms: Farm[];
  crops: FarmCropRecord[];
  requests: IrrigationRequest[];
  telemetry: Record<string, PumpTelemetry>;
  pumpHealth: Record<string, PumpHealthReport>;
  satelliteObs: SatelliteObservation[];
  weather: WeatherDataPayload;
  cycloneAlert: CycloneAlert;
  audits: WaterEnergyAudit[];
  healthScores: SchemeHealthScore[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];

  // Actions
  updateFarmerVerification: (farmerId: string, status: VerificationStatus, notes: string, officerName: string) => void;
  reviewIrrigationRequest: (
    requestId: string,
    decision: 'approve' | 'reject',
    reason: string,
    allocatedHours: number,
    officerId: string,
    officerName: string
  ) => void;
  togglePumpState: (pumpId: string, targetStatus: 'running' | 'idle') => void;
  reportPumpFault: (pumpId: string, reason: string, operatorName: string) => void;
  updateCycloneStatus: (status: 'active' | 'resolved') => void;
  addSchedule: (schedule: PumpSchedule) => void;
  markNotificationRead: (id: string) => void;
}

const DataStoreContext = createContext<DataStoreContextType | undefined>(undefined);

export const DataStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [schemes] = useState<LiftSchemeConfig[]>(ODISHA_LIFT_SCHEMES);
  const [farmers, setFarmers] = useState<FarmerProfile[]>(INITIAL_FARMERS);
  const [farms] = useState<Farm[]>(INITIAL_FARMS);
  const [crops] = useState<FarmCropRecord[]>(INITIAL_CROPS);
  const [requests, setRequests] = useState<IrrigationRequest[]>(INITIAL_REQUESTS);
  const [telemetry, setTelemetry] = useState<Record<string, PumpTelemetry>>(INITIAL_PUMP_TELEMETRY);
  const [pumpHealth, setPumpHealth] = useState<Record<string, PumpHealthReport>>(INITIAL_PUMP_HEALTH);
  const [satelliteObs] = useState<SatelliteObservation[]>(INITIAL_SATELLITE_OBSERVATIONS);
  const [weather] = useState<WeatherDataPayload>(INITIAL_WEATHER);
  const [cycloneAlert, setCycloneAlert] = useState<CycloneAlert>(INITIAL_CYCLONE_ALERT);
  const [audits] = useState<WaterEnergyAudit[]>(INITIAL_WATER_ENERGY_AUDITS);
  const [healthScores] = useState<SchemeHealthScore[]>(INITIAL_SCHEME_HEALTH_SCORES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([
    {
      id: 'log_001',
      timestamp: '2026-11-28T14:30:00Z',
      actorUserId: 'u_officer_001',
      actorRole: 'officer',
      actorName: 'Er. Soumya Ranjan Das',
      action: 'APPROVE_IRRIGATION_REQUEST',
      targetEntity: 'IrrigationRequest',
      targetId: 'req_002',
      details: { allocatedHours: 4.0, volumeLitres: 550000 },
    },
  ]);

  // Farmer verification
  const updateFarmerVerification = (
    farmerId: string,
    status: VerificationStatus,
    notes: string,
    officerName: string
  ) => {
    setFarmers((prev) =>
      prev.map((f) => (f.farmerId === farmerId ? { ...f, verificationStatus: status, verificationNotes: notes } : f))
    );

    const log: AuditLogEntry = {
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorUserId: 'officer_user',
      actorRole: 'officer',
      actorName: officerName,
      action: `VERIFY_FARMER_${status.toUpperCase()}`,
      targetEntity: 'FarmerProfile',
      targetId: farmerId,
      details: { notes, status },
    };
    setAuditLogs((prev) => [log, ...prev]);

    // Add farmer notification
    const newNotif: NotificationItem = {
      id: `notif_${Date.now()}`,
      recipientUserId: farmerId,
      recipientRole: 'farmer',
      title: `Registration ${status === 'verified' ? 'Approved' : 'Status Updated'}`,
      odiaTitle: `ପଞ୍ଜୀକରଣ ସ୍ଥିତି: ${status === 'verified' ? 'ଅନୁମୋଦିତ' : status}`,
      message: `Your farmer account status has been marked as ${status}. Notes: ${notes}`,
      type: status === 'verified' ? 'success' : 'warning',
      createdAt: new Date().toISOString(),
      read: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  // Review Irrigation Request (Approve / Reject with mandatory reason)
  const reviewIrrigationRequest = (
    requestId: string,
    decision: 'approve' | 'reject',
    reason: string,
    allocatedHours: number,
    officerId: string,
    officerName: string
  ) => {
    setRequests((prev) =>
      prev.map((r) => {
        if (r.id !== requestId) return r;
        return {
          ...r,
          status: decision === 'approve' ? 'approved' : 'rejected',
          officerReview: {
            officerId,
            officerName,
            reviewedAt: new Date().toISOString(),
            decisionReason: reason,
            allocatedHours: decision === 'approve' ? allocatedHours : 0,
            allocatedVolumeLitres: decision === 'approve' ? Math.round(allocatedHours * 125000) : 0,
          },
        };
      })
    );

    // Audit log
    const log: AuditLogEntry = {
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorUserId: officerId,
      actorRole: 'officer',
      actorName: officerName,
      action: decision === 'approve' ? 'APPROVE_IRRIGATION_REQUEST' : 'REJECT_IRRIGATION_REQUEST',
      targetEntity: 'IrrigationRequest',
      targetId: requestId,
      details: { decision, reason, allocatedHours },
    };
    setAuditLogs((prev) => [log, ...prev]);

    // Send notification
    const req = requests.find((r) => r.id === requestId);
    if (req) {
      const newNotif: NotificationItem = {
        id: `notif_${Date.now()}`,
        recipientUserId: req.farmerId,
        recipientRole: 'farmer',
        title: decision === 'approve' ? 'Irrigation Request Approved!' : 'Irrigation Request Rejected',
        odiaTitle: decision === 'approve' ? 'ଜଳସେଚନ ଆବେଦନ ଅନୁମୋଦିତ!' : 'ଜଳସେଚନ ଆବେଦନ ଖାରଜ କରାଗଲା',
        message:
          decision === 'approve'
            ? `Your request for ${allocatedHours} hours has been approved by ${officerName}. Volume: ~${Math.round(
                allocatedHours * 125000
              ).toLocaleString()} Litres.`
            : `Your request was rejected. Official reason: ${reason}`,
        type: decision === 'approve' ? 'success' : 'alert',
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [newNotif, ...prev]);
    }
  };

  // Toggle Pump manual state
  const togglePumpState = (pumpId: string, targetStatus: 'running' | 'idle') => {
    setTelemetry((prev) => {
      const current = prev[pumpId];
      if (!current) return prev;
      return {
        ...prev,
        [pumpId]: {
          ...current,
          status: targetStatus,
          currentAmps: targetStatus === 'running' ? 56.5 : 0.0,
          flowRateLps: targetStatus === 'running' ? 140.0 : 0.0,
          powerKw: targetStatus === 'running' ? 37.0 : 0.0,
          deliveryPressureBar: targetStatus === 'running' ? 2.1 : 0.0,
          timestamp: new Date().toISOString(),
        },
      };
    });
  };

  // Report Fault
  const reportPumpFault = (pumpId: string, reason: string, operatorName: string) => {
    setTelemetry((prev) => {
      const current = prev[pumpId];
      if (!current) return prev;
      return {
        ...prev,
        [pumpId]: {
          ...current,
          status: 'fault',
          currentAmps: 0,
          flowRateLps: 0,
          powerKw: 0,
          timestamp: new Date().toISOString(),
        },
      };
    });

    setPumpHealth((prev) => {
      const current = prev[pumpId] || {
        pumpId,
        pumpName: pumpId,
        schemeId: 'scheme_hirakud_01',
        healthScore: 50,
        status: 'warning',
        anomaliesDetected: [],
        explanation: '',
        lastMaintenanceDate: '2026-10-01',
        nextScheduledMaintenance: '2026-12-01',
        dataClassification: 'simulated',
      };
      return {
        ...prev,
        [pumpId]: {
          ...current,
          status: 'critical',
          healthScore: Math.max(20, current.healthScore - 30),
          anomaliesDetected: [reason, ...current.anomaliesDetected],
          explanation: `Reported by Operator ${operatorName}: ${reason}`,
        },
      };
    });
  };

  const updateCycloneStatus = (status: 'active' | 'resolved') => {
    setCycloneAlert((prev) => ({ ...prev, status }));
  };

  const addSchedule = (schedule: PumpSchedule) => {
    // Notify target farmers
    schedule.targetFarmerIds.forEach((fId) => {
      const newNotif: NotificationItem = {
        id: `notif_${Date.now()}_${fId}`,
        recipientUserId: fId,
        recipientRole: 'farmer',
        title: 'New Irrigation Schedule Posted',
        odiaTitle: 'ନୂତନ ଜଳସେଚନ କାର୍ଯ୍ୟସୂଚୀ ଜାରି',
        message: `Your farm is scheduled for lift irrigation on ${new Date(
          schedule.startTime
        ).toLocaleDateString()} from ${new Date(schedule.startTime).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })} to ${new Date(schedule.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
        type: 'info',
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [newNotif, ...prev]);
    });
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  return (
    <DataStoreContext.Provider
      value={{
        schemes,
        farmers,
        farms,
        crops,
        requests,
        telemetry,
        pumpHealth,
        satelliteObs,
        weather,
        cycloneAlert,
        audits,
        healthScores,
        notifications,
        auditLogs,
        updateFarmerVerification,
        reviewIrrigationRequest,
        togglePumpState,
        reportPumpFault,
        updateCycloneStatus,
        addSchedule,
        markNotificationRead,
      }}
    >
      {children}
    </DataStoreContext.Provider>
  );
};

export const useDataStore = () => {
  const context = useContext(DataStoreContext);
  if (!context) {
    throw new Error('useDataStore must be used within a DataStoreProvider');
  }
  return context;
};

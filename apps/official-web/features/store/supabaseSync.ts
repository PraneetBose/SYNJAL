import { supabase } from '../supabase/client';
import { supabaseAdmin } from '../supabase/serverAdmin';
import {
  FarmerProfile,
  Farm,
  IrrigationRequest,
  PumpTelemetry,
  WaterEnergyAudit,
  SchemeHealthScore,
} from '../../../../shared/types/index.ts';

/**
 * Live Supabase Data Service
 * Interacts with PostgreSQL tables with RLS and schema fallbacks
 */

export async function fetchLiveSchemes() {
  try {
    const { data, error } = await supabase.from('schemes').select('*, pumps(*)');
    if (error || !data || data.length === 0) return null;
    return data;
  } catch {
    return null;
  }
}

export async function fetchLiveFarmers(): Promise<FarmerProfile[] | null> {
  try {
    const { data, error } = await supabase.from('farmer_profiles').select('*');
    if (error || !data || data.length === 0) return null;
    return data as FarmerProfile[];
  } catch {
    return null;
  }
}

export async function fetchLiveRequests(): Promise<IrrigationRequest[] | null> {
  try {
    const { data, error } = await supabase.from('irrigation_requests').select('*');
    if (error || !data || data.length === 0) return null;
    return data as IrrigationRequest[];
  } catch {
    return null;
  }
}

export async function submitLiveIrrigationRequest(req: Partial<IrrigationRequest>) {
  try {
    const { data, error } = await supabase.from('irrigation_requests').insert([req]).select();
    if (error) throw error;
    return data;
  } catch (err) {
    console.warn('[Supabase Sync] Direct insert failed, local state retained:', err);
    return null;
  }
}

export async function updateLiveRequestDecision(
  requestId: string,
  status: 'approved' | 'rejected',
  decisionReason: string,
  allocatedHours: number,
  officerId: string,
  officerName: string
) {
  try {
    const { data, error } = await supabase
      .from('irrigation_requests')
      .update({
        status,
        decision_reason: decisionReason,
        allocated_hours: allocatedHours,
        allocated_volume_litres: Math.round(allocatedHours * 125000),
        officer_name: officerName,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', requestId)
      .select();

    if (error) throw error;
    return data;
  } catch (err) {
    console.warn('[Supabase Sync] Update failed:', err);
    return null;
  }
}

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect, Line } from 'react-native-svg';
import {
  ArrowLeft,
  Droplets,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Bell,
  RefreshCw,
} from 'lucide-react-native';
import { useFarmerData } from '../src/services/storage';
import { COLORS } from '../src/theme/colors';
import type { AdvisorNotificationCondition } from '../src/shared/irrigation-engine/index.ts';

export default function WaterAdvisorScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    session,
    crop,
    soilReading,
    isSoilLive,
    liveWeather,
    waterAdvisorReport,
    schemeMonitoring,
    advisorPrefs,
    updateAdvisorPrefs,
    refreshSoilReading,
    language,
  } = useFarmerData();

  const isOdia = language === 'or';
  const rec = waterAdvisorReport?.recommendation;
  const exp = waterAdvisorReport?.explanation;
  const waterLoss = waterAdvisorReport?.waterLoss;
  const energy = waterAdvisorReport?.energyAnalytics;
  const insights = waterAdvisorReport?.insights || [];

  const soilCalc = rec?.calculationDetails?.soil as
    | {
        fieldCapacityPct?: number;
        permanentWiltingPointPct?: number;
        triggerMoisturePct?: number;
        currentMoisturePct?: number;
        readilyAvailableWaterPct?: number;
        depletionPct?: number;
      }
    | undefined;

  const currentMoisturePct = soilReading ? soilReading.moisturePercent : null;
  const triggerPct = soilCalc?.triggerMoisturePct ?? null;

  const toggleCondition = (key: AdvisorNotificationCondition) => {
    void updateAdvisorPrefs({
      ...advisorPrefs,
      enabledConditions: {
        ...advisorPrefs.enabledConditions,
        [key]: !advisorPrefs.enabledConditions[key],
      },
    });
  };

  const refreshAll = () => {
    void refreshSoilReading();
    void liveWeather.refresh();
    void schemeMonitoring.refresh();
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 24) + 6 }]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.75}
        >
          <ArrowLeft size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.pageTitle}>
            {isOdia ? 'ସ୍ମାର୍ଟ ଜଳ ଓ ଶକ୍ତି ପରାମର୍ଶଦାତା' : 'Smart Water & Energy Advisor'}
          </Text>
          <Text style={styles.pageSub}>
            {session?.schemeName || (isOdia ? 'ଜଳସେଚନ ଯୋଜନା' : 'Assigned Irrigation Scheme')}
          </Text>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={refreshAll} activeOpacity={0.75}>
          <RefreshCw size={16} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 24) + 28 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. SMART IRRIGATION DECISION & SOIL / WEATHER INPUTS */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.titleRow}>
              <Droplets size={18} color={COLORS.primary} />
              <Text style={styles.cardTitle}>
                {isOdia ? 'ନିୟମ-ଆଧାରିତ ଜଳସେଚନ ପରାମର୍ଶ' : 'Rule-Based Irrigation Advisor'}
              </Text>
            </View>
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>
                {rec?.confidenceStatus?.replace(/_/g, ' ') || 'NO DATA'}
              </Text>
            </View>
          </View>

          {rec && exp ? (
            <>
              <View style={styles.decisionBanner}>
                <Text style={styles.decisionHeadline}>
                  {isOdia ? exp.or.headline : exp.en.headline}
                </Text>
                <Text style={styles.decisionCode}>
                  {rec.decision.replace(/_/g, ' ')} • Priority: {rec.priority}
                </Text>
                <Text style={styles.decisionBody}>
                  {isOdia ? exp.or.summary : exp.en.summary}
                </Text>
              </View>

              {/* Lightweight SVG Soil Moisture vs RAW Trigger Indicator */}
              <View style={styles.svgBox}>
                <Text style={styles.svgLabel}>
                  {isOdia
                    ? `ମାଟି ଆର୍ଦ୍ରତା: ${currentMoisturePct !== null ? `${currentMoisturePct}%` : 'ଉପଲବ୍ଧ ନାହିଁ'} | ସୀମା: ${triggerPct !== null ? `${triggerPct}%` : '--'}`
                    : `Live Moisture: ${currentMoisturePct !== null ? `${currentMoisturePct}%` : 'Unavailable'} | Crop Trigger Threshold: ${triggerPct !== null ? `${triggerPct}%` : '--'}`}
                </Text>
                <Svg width="100%" height={22} viewBox="0 0 280 22">
                  <Rect x={0} y={6} width={280} height={10} rx={5} fill="#EAE6DC" />
                  {currentMoisturePct !== null ? (
                    <Rect
                      x={0}
                      y={6}
                      width={Math.max(4, Math.min(280, (currentMoisturePct / 100) * 280))}
                      height={10}
                      rx={5}
                      fill={
                        triggerPct !== null && currentMoisturePct <= triggerPct
                          ? '#D9534F'
                          : '#23865A'
                      }
                    />
                  ) : null}
                  {triggerPct !== null ? (
                    <Line
                      x1={Math.max(4, Math.min(276, (triggerPct / 100) * 280))}
                      y1={2}
                      x2={Math.max(4, Math.min(276, (triggerPct / 100) * 280))}
                      y2={20}
                      stroke="#1D2B22"
                      strokeWidth={2}
                    />
                  ) : null}
                </Svg>
                <Text style={styles.metaHint}>
                  {soilReading
                    ? `${isSoilLive ? 'MEASURED LIVE' : 'STALE SENSOR'} (${soilReading.deviceId}) • ${new Date(soilReading.recordedAt).toLocaleString()}`
                    : 'MEASUREMENT MISSING — connect field probe for live depletion check'}
                </Text>
              </View>

              {/* Structured Metrics Grid */}
              <View style={styles.metricsRow}>
                <View style={styles.metricTile}>
                  <Text style={styles.metricLabel}>
                    {isOdia ? 'ଆନୁମାନିକ ଜଳ' : 'EST. WATER DEMAND'}
                  </Text>
                  <Text style={styles.metricVal}>
                    {rec.estimatedWaterRequirementM3 !== null
                      ? `${rec.estimatedWaterRequirementM3} m³`
                      : '—'}
                  </Text>
                  <Text style={styles.metricSub}>
                    {crop?.cropName || 'Crop'} • {rec.grossRequirementMm ?? '--'} mm gross
                  </Text>
                </View>
                <View style={styles.metricTile}>
                  <Text style={styles.metricLabel}>
                    {isOdia ? 'ବର୍ଷା ଓ ET0' : 'LIVE WEATHER & RAIN'}
                  </Text>
                  <Text style={styles.metricVal}>
                    {liveWeather.status === 'live'
                      ? `${liveWeather.recentRainfallMm ?? 0} mm`
                      : 'Unavailable'}
                  </Text>
                  <Text style={styles.metricSub}>
                    {liveWeather.status === 'live'
                      ? `ET0: ${liveWeather.todayEt0MmPerDay ?? '--'} mm/d`
                      : 'Offline / unverified'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.requestActionBtn}
                onPress={() => router.push('/(tabs)/irrigation?mode=water')}
                activeOpacity={0.85}
              >
                <Text style={styles.requestActionText}>
                  {isOdia
                    ? '💧 ଜଳସେଚନ ଆବେଦନ ପଠାନ୍ତୁ (ଅନୁମୋଦନ ଆବଶ୍ୟକ) →'
                    : '💧 Request Water Allocation (Subject to Approval) →'}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text style={styles.emptyText}>
              Complete farmer & crop profile setup to activate recommendations.
            </Text>
          )}
        </View>

        {/* 2. WATER LOSS MONITORING */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.titleRow}>
              <AlertTriangle size={18} color="#B86B1A" />
              <Text style={styles.cardTitle}>
                {isOdia ? 'ଜଳ କ୍ଷତି ନିରୀକ୍ଷଣ' : 'Water Loss Monitoring'}
              </Text>
            </View>
            <View
              style={[
                styles.basisPill,
                waterLoss?.measurementStatus === 'measured'
                  ? styles.basisMeasured
                  : styles.basisUnavailable,
              ]}
            >
              <Text style={styles.basisText}>
                {(waterLoss?.measurementStatus || 'unavailable').toUpperCase()}
                {waterLoss?.isSimulated ? ' (SIM)' : ''}
              </Text>
            </View>
          </View>

          {waterLoss?.monitoringSupported && waterLoss.status !== 'UNSUPPORTED_NO_METER' ? (
            <>
              <View style={styles.metricsRow}>
                <View style={styles.metricTile}>
                  <Text style={styles.metricLabel}>WATER PUMPED</Text>
                  <Text style={styles.metricVal}>
                    {(waterLoss.totalWaterPumpedLitres ?? 0).toLocaleString('en-IN')} L
                  </Text>
                </View>
                <View style={styles.metricTile}>
                  <Text style={styles.metricLabel}>WATER DELIVERED</Text>
                  <Text style={styles.metricVal}>
                    {(waterLoss.totalWaterDeliveredLitres ?? 0).toLocaleString('en-IN')} L
                  </Text>
                </View>
              </View>

              <View style={styles.metricsRow}>
                <View style={styles.metricTile}>
                  <Text style={styles.metricLabel}>UNACCOUNTED</Text>
                  <Text style={styles.metricVal}>
                    {(waterLoss.unaccountedWaterLitres ?? 0).toLocaleString('en-IN')} L
                  </Text>
                </View>
                <View style={styles.metricTile}>
                  <Text style={styles.metricLabel}>LOSS PERCENTAGE</Text>
                  <Text style={[styles.metricVal, { color: '#B86B1A' }]}>
                    {waterLoss.lossPercentage ?? 0}%
                  </Text>
                </View>
              </View>

              <Text style={styles.explainNote}>
                {isOdia ? waterLoss.summaryOr : waterLoss.summaryEn}
              </Text>
            </>
          ) : (
            <View style={styles.unsupportedBox}>
              <Text style={styles.unsupportedTitle}>
                {isOdia ? 'ମିଟର ତଥ୍ୟ ଉପଲବ୍ଧ ନାହିଁ' : 'Flow-Meter Monitoring Not Yet Active'}
              </Text>
              <Text style={styles.explainNote}>
                {isOdia
                  ? waterLoss?.summaryOr ||
                    'ଆପଣଙ୍କ ଯୋଜନାରେ ଜଳ ପ୍ରବାହ ମିଟର ସଂଯୋଗ ହୋଇନାହିଁ।'
                  : waterLoss?.summaryEn ||
                    'Water loss monitoring is not yet supported for your scheme because intake/outlet flow meters are unavailable.'}
              </Text>
            </View>
          )}
        </View>

        {/* 3. ENERGY & OPERATING COST MONITORING */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.titleRow}>
              <Zap size={18} color={COLORS.primary} />
              <Text style={styles.cardTitle}>
                {isOdia ? 'ବିଦ୍ୟୁତ ଓ ଖର୍ଚ୍ଚ ନିରୀକ୍ଷଣ' : 'Energy & Cost Monitoring'}
              </Text>
            </View>
            <View
              style={[
                styles.basisPill,
                energy?.dataBasis === 'measured'
                  ? styles.basisMeasured
                  : energy?.dataBasis === 'estimated'
                  ? styles.basisEstimated
                  : styles.basisUnavailable,
              ]}
            >
              <Text style={styles.basisText}>
                {(energy?.dataBasis || 'unavailable').toUpperCase()}
              </Text>
            </View>
          </View>

          {energy && energy.dataBasis !== 'unavailable' ? (
            <>
              <View style={styles.metricsRow}>
                <View style={styles.metricTile}>
                  <Text style={styles.metricLabel}>PUMP RUNTIME</Text>
                  <Text style={styles.metricVal}>
                    {energy.pumpRuntimeHours !== null ? `${energy.pumpRuntimeHours} hrs` : '—'}
                  </Text>
                  <Text style={styles.metricSub}>{energy.dataBasis}</Text>
                </View>
                <View style={styles.metricTile}>
                  <Text style={styles.metricLabel}>ELECTRICITY</Text>
                  <Text style={styles.metricVal}>
                    {energy.electricityConsumedKwh !== null
                      ? `${energy.electricityConsumedKwh} kWh`
                      : '—'}
                  </Text>
                  <Text style={styles.metricSub}>
                    {energy.discom} @ ₹{energy.applicableRateInrPerUnit}/u
                  </Text>
                </View>
              </View>

              <View style={styles.metricsRow}>
                <View style={styles.metricTile}>
                  <Text style={styles.metricLabel}>EST. POWER COST</Text>
                  <Text style={styles.metricVal}>
                    {energy.estimatedElectricityCostInr !== null
                      ? `₹${energy.estimatedElectricityCostInr.toLocaleString('en-IN')}`
                      : '—'}
                  </Text>
                  <Text style={styles.metricSub}>
                    {energy.energyCostPerM3Inr !== null
                      ? `₹${energy.energyCostPerM3Inr}/m³ water`
                      : energy.tariffOrderRef}
                  </Text>
                </View>
                <View style={styles.metricTile}>
                  <Text style={styles.metricLabel}>WATER / kWh</Text>
                  <Text style={styles.metricVal}>
                    {energy.waterDeliveredPerKwhLitres !== null
                      ? `${energy.waterDeliveredPerKwhLitres.toLocaleString('en-IN')} L`
                      : '—'}
                  </Text>
                  <Text style={styles.metricSub}>
                    {energy.energyIntensityKwhPer1000L !== null
                      ? `${energy.energyIntensityKwhPer1000L} kWh/1,000L`
                      : ''}
                  </Text>
                </View>
              </View>
              <Text style={styles.explainNote}>
                {isOdia ? energy.summaryOr : energy.summaryEn}
              </Text>
            </>
          ) : (
            <View style={styles.unsupportedBox}>
              <Text style={styles.unsupportedTitle}>
                {isOdia ? 'ବିଦ୍ୟୁତ ମିଟର ତଥ୍ୟ ନାହିଁ' : 'No Verified Pump Energy Readings Yet'}
              </Text>
              <Text style={styles.explainNote}>
                {isOdia ? energy?.summaryOr : energy?.summaryEn}
              </Text>
            </View>
          )}
        </View>

        {/* 4. TRACEABLE WATER EFFICIENCY INSIGHTS */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.titleRow}>
              <CheckCircle2 size={18} color={COLORS.primary} />
              <Text style={styles.cardTitle}>
                {isOdia ? 'ଜଳ ଦକ୍ଷତା ସୂଚନା' : 'Water Efficiency Insights'}
              </Text>
            </View>
          </View>

          {insights.length === 0 ? (
            <Text style={styles.emptyText}>
              {isOdia
                ? 'ବର୍ତ୍ତମାନ କୌଣସି ସତର୍କତା ସୂଚନା ନାହିଁ।'
                : 'No actionable water or energy alerts triggered from currently verified sensors.'}
            </Text>
          ) : (
            insights.map((ins) => (
              <View key={ins.id} style={styles.insightCard}>
                <View style={styles.insightTopRow}>
                  <Text style={styles.insightTitle}>
                    {isOdia ? ins.titleOr : ins.titleEn}
                  </Text>
                  <Text style={styles.insightBasis}>{ins.measurementStatus.toUpperCase()}</Text>
                </View>
                <Text style={styles.insightMsg}>
                  {isOdia ? ins.messageOr : ins.messageEn}
                </Text>
                <Text style={styles.insightTrace}>
                  Source: {ins.sourceData} • {new Date(ins.timestamp).toLocaleString()}
                </Text>
              </View>
            ))
          )}
        </View>

        {/* 5. NOTIFICATION PREFERENCES & COOLDOWN */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.titleRow}>
              <Bell size={18} color={COLORS.primary} />
              <Text style={styles.cardTitle}>
                {isOdia ? 'ସୂଚନା ନିୟନ୍ତ୍ରଣ' : 'Smart Advisor Alerts'}
              </Text>
            </View>
            <Switch
              value={!advisorPrefs.paused}
              onValueChange={(active) =>
                void updateAdvisorPrefs({ ...advisorPrefs, paused: !active })
              }
            />
          </View>
          <Text style={styles.metaHint}>
            {isOdia
              ? `ସମାନ ସୂଚନା ମଧ୍ୟରେ ${advisorPrefs.cooldownMinutes} ମିନିଟ୍ ବ୍ୟବଧାନ`
              : `Anti-spam cooldown: ${advisorPrefs.cooldownMinutes} mins between repeated alerts.`}
          </Text>

          {(
            [
              ['IRRIGATION_REQUIRED', isOdia ? 'ଜଳସେଚନ ଆବଶ୍ୟକ ସତର୍କତା' : 'Irrigation Needed Alerts'],
              ['RAINFALL_REDUCES_NEED', isOdia ? 'ବର୍ଷା ସଞ୍ଚୟ ସୂଚନା' : 'Rainfall Deferral Notices'],
              ['WATER_DELIVERY_DIFFERENCE', isOdia ? 'ଜଳ କ୍ଷତି ସତର୍କତା' : 'Water Delivery Difference'],
              ['HIGH_PUMP_ENERGY', isOdia ? 'ଅଧିକ ବିଦ୍ୟୁତ ଖର୍ଚ୍ଚ' : 'High Pump Energy Usage'],
            ] as Array<[AdvisorNotificationCondition, string]>
          ).map(([condKey, label]) => (
            <View key={condKey} style={styles.prefRow}>
              <Text style={styles.prefLabel}>{label}</Text>
              <Switch
                disabled={advisorPrefs.paused}
                value={advisorPrefs.enabledConditions[condKey]}
                onValueChange={() => toggleCondition(condKey)}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EAF2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  pageSub: { fontSize: 11, color: COLORS.textSecondary, marginTop: 1 },
  scroll: { paddingHorizontal: 18, paddingTop: 6, gap: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  badgePill: {
    backgroundColor: '#EAF2E2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: { fontSize: 9, fontWeight: '800', color: COLORS.primary },
  basisPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  basisMeasured: { backgroundColor: '#E0F2E9' },
  basisEstimated: { backgroundColor: '#FFF4E0' },
  basisUnavailable: { backgroundColor: '#F2EFE6' },
  basisText: { fontSize: 9, fontWeight: '800', color: COLORS.textPrimary },
  decisionBanner: {
    backgroundColor: '#F8F6EF',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  decisionHeadline: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  decisionCode: { fontSize: 10, fontWeight: '700', color: COLORS.primary, marginTop: 2 },
  decisionBody: { fontSize: 12, color: COLORS.textSecondary, marginTop: 6, lineHeight: 17 },
  svgBox: {
    backgroundColor: '#FAF9F4',
    borderRadius: 14,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EDE9DC',
  },
  svgLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  metaHint: { fontSize: 10, color: COLORS.textSecondary, marginTop: 4 },
  metricsRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  metricTile: {
    flex: 1,
    backgroundColor: '#F8F6EF',
    borderRadius: 14,
    padding: 11,
  },
  metricLabel: { fontSize: 9, fontWeight: '700', color: COLORS.textSecondary },
  metricVal: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary, marginTop: 3 },
  metricSub: { fontSize: 10, color: COLORS.textSecondary, marginTop: 2 },
  requestActionBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 6,
  },
  requestActionText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  unsupportedBox: {
    backgroundColor: '#FAF8F0',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#ECE7D8',
  },
  unsupportedTitle: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  explainNote: { fontSize: 11, color: COLORS.textSecondary, lineHeight: 16, marginTop: 4 },
  emptyText: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18 },
  insightCard: {
    backgroundColor: '#F8F6EF',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  insightTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  insightTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  insightBasis: { fontSize: 9, fontWeight: '800', color: COLORS.primary },
  insightMsg: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4, lineHeight: 17 },
  insightTrace: { fontSize: 10, color: COLORS.textMuted, marginTop: 4 },
  prefRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1EFE7',
    marginTop: 4,
  },
  prefLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
});

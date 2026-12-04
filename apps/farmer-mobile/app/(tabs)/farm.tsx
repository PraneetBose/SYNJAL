import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFarmerData } from '../../src/services/storage';
import { COLORS } from '../../src/theme/colors';
import { ODISHA_CROP_CALENDARS } from '../../src/shared/constants/odisha';
import { useLiveSoilMoisture, formatSensorAge } from '../../src/services/soilSensorService';

export default function FarmScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { farm, crop, session, language, t } = useFarmerData();
  const { reading: soilReading, isLive: isSoilLive, pairedDeviceId, refresh: refreshSoil } =
    useLiveSoilMoisture(session?.farmerId);

  const cropDef = ODISHA_CROP_CALENDARS[crop?.cropId || 'paddy_kharif'] || ODISHA_CROP_CALENDARS.paddy_kharif;

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 24) + 6 }]}>
      {/* Top Bar matching Phenomenon Studio style */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.pageTitle}>{t.fieldsTitle}</Text>
          <Text style={styles.pageSubtitle}>{t.fieldsSubtitle}</Text>
        </View>
        <TouchableOpacity
          style={styles.copilotPill}
          onPress={() => router.push('/copilot')}
          activeOpacity={0.8}
        >
          <Text style={styles.copilotIcon}>✨</Text>
          <Text style={styles.copilotText}>{t.copilotAi}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Farm Overview Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.farmTitle}>{farm?.name || (language === 'or' ? 'ମୋର କ୍ଷେତ' : 'My Farm')}</Text>
              <Text style={styles.locationSub}>
                {farm?.village}, {session?.district?.toUpperCase()}
              </Text>
            </View>
            <View style={styles.leafBadge}>
              <Text style={{ fontSize: 18 }}>🌾</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>{t.totalArea}</Text>
              <Text style={styles.statVal}>{farm?.totalAreaAcres} {t.acres}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>{t.registeredPlots}</Text>
              <Text style={styles.statVal}>{farm?.plots.length || 1}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>{t.soilType}</Text>
              <Text style={styles.statVal}>{language === 'or' ? 'ମଟିକାଦୁଅ' : 'Clay Loam'}</Text>
            </View>
          </View>

          <View style={styles.coordsBox}>
            <Text style={styles.coordsText}>
              📍 {t.gpsCoordinates}: Lat {farm?.coordinates.latitude.toFixed(4)}, Long {farm?.coordinates.longitude.toFixed(4)}
            </Text>
          </View>
        </View>

        {/* Live Field Soil Sensor Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>
                🌱 {language === 'or' ? 'ଜୀବନ୍ତ ମୃତ୍ତିକା ସେନ୍ସର' : 'Live Field Soil Probe'}
              </Text>
              <Text style={styles.locationSub}>
                {soilReading
                  ? `${soilReading.deviceId} • ${isSoilLive ? 'LIVE' : 'LAST SYNC'} ${formatSensorAge(
                      soilReading.recordedAt,
                      language === 'or'
                    )}`
                  : `${pairedDeviceId} • ${
                      language === 'or' ? 'ସେନ୍ସର ଡାଟା ଅପେକ୍ଷାରେ...' : 'Waiting for ESP32 upload...'
                    }`}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.sensorRefreshBtn}
              onPress={() => void refreshSoil()}
              activeOpacity={0.75}
            >
              <Text style={styles.sensorRefreshText}>↻ Sync</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>
                {language === 'or' ? 'ଆର୍ଦ୍ରତା' : 'Moisture'}
              </Text>
              <Text
                style={[
                  styles.statVal,
                  soilReading && soilReading.moisturePercent < 30 && { color: '#C0392B' },
                ]}
              >
                {soilReading ? `${soilReading.moisturePercent}%` : '--'}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>RAW ADC</Text>
              <Text style={styles.statVal}>{soilReading ? soilReading.rawAdc : '--'}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>
                {language === 'or' ? 'ଅବସ୍ଥା' : 'Status'}
              </Text>
              <Text
                style={[
                  styles.statVal,
                  {
                    color: !soilReading
                      ? COLORS.textSecondary
                      : soilReading.moisturePercent < 30
                      ? '#C0392B'
                      : '#23865A',
                  },
                ]}
              >
                {!soilReading
                  ? language === 'or'
                    ? 'ଅଫଲାଇନ୍'
                    : 'Offline'
                  : soilReading.moisturePercent < 30
                  ? language === 'or'
                    ? 'ଶୁଖିଲା'
                    : 'Dry Alert'
                  : language === 'or'
                  ? 'ଉତ୍ତମ'
                  : 'Optimal'}
              </Text>
            </View>
          </View>
        </View>

        {/* Plots List */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t.plotBoundaries}</Text>
          {farm?.plots.map((plot) => (
            <View key={plot.id} style={styles.plotItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.plotNum}>{plot.plotNumber}</Text>
                <Text style={styles.plotSoil}>
                  {t.soilType}: {plot.soilType}
                </Text>
              </View>
              <View style={styles.plotAreaBadge}>
                <Text style={styles.plotAreaText}>{plot.areaAcres} {t.acres}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Odisha Crop Calendar Timeline */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {t.cropCalendar} — {language === 'or' ? cropDef.odiaName : cropDef.cropName}
          </Text>
          <Text style={styles.calendarSub}>
            {cropDef.durationDays} {t.days} • {crop?.season.toUpperCase()}
          </Text>

          <View style={styles.timeline}>
            {cropDef.stages.map((stg, idx) => {
              const isCurrent = crop?.currentStageName === stg.stageName;
              return (
                <View key={idx} style={styles.timelineItem}>
                  <View style={[styles.timelineDot, isCurrent && styles.timelineDotActive]} />
                  <View style={[styles.timelineContent, isCurrent && styles.timelineContentActive]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={[styles.stageHeading, isCurrent && styles.stageHeadingActive]}>
                        {language === 'or' ? stg.odiaName : stg.stageName}
                      </Text>
                      <Text style={styles.stageDays}>
                        {stg.startDay}–{stg.endDay} {t.days}
                      </Text>
                    </View>
                    <Text style={styles.stageAdvisory}>{stg.advisoryNotes}</Text>
                    <View style={styles.stageMetaRow}>
                      <Text style={styles.depthText}>
                        {t.recommendedDepth}: {stg.recommendedDepthMm} mm
                      </Text>
                      <Text style={styles.demandText}>
                        {t.waterDemand}: {stg.waterDemandLevel.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background, // #F6F4EB
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontFamily: 'serif',
  },
  pageSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  copilotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.badgePeach,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 4,
  },
  copilotIcon: {
    fontSize: 13,
  },
  copilotText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8A4A32',
  },
  scroll: {
    paddingHorizontal: 16,
    paddingBottom: 155,
    gap: 16,
  },
  card: {
    backgroundColor: COLORS.cardBg, // #FFFFFF
    borderRadius: 24,
    padding: 20,
    shadowColor: '#17251D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  farmTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontFamily: 'serif',
  },
  locationSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  leafBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#F9F8F3',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 10,
    marginVertical: 16,
  },
  statCol: {
    alignItems: 'center',
    flex: 1,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#E8E5DA',
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  statVal: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  coordsBox: {
    backgroundColor: COLORS.mint,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  coordsText: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontFamily: 'serif',
    marginBottom: 8,
  },
  calendarSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  plotItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9F8F3',
    padding: 14,
    borderRadius: 16,
    marginTop: 10,
  },
  plotNum: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  plotSoil: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  plotAreaBadge: {
    backgroundColor: COLORS.mint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  plotAreaText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  timeline: {
    gap: 14,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#D1CEC4',
    marginTop: 6,
  },
  timelineDotActive: {
    backgroundColor: COLORS.primary,
    transform: [{ scale: 1.2 }],
  },
  timelineContent: {
    flex: 1,
    backgroundColor: '#F9F8F3',
    padding: 14,
    borderRadius: 16,
  },
  timelineContentActive: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  stageHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  stageHeadingActive: {
    color: COLORS.primary,
  },
  stageDays: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  stageAdvisory: {
    fontSize: 11,
    color: COLORS.textSecondary,
    lineHeight: 16,
    marginTop: 6,
  },
  stageMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#EBE8DF',
  },
  depthText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  demandText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  sensorRefreshBtn: {
    backgroundColor: '#EDF4E8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  sensorRefreshText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
});

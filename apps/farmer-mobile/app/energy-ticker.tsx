import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Animated,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Defs, LinearGradient, Stop, Circle, Line } from 'react-native-svg';
import { TrendingUp, TrendingDown, Zap, ArrowLeft } from 'lucide-react-native';
import { useFarmerData } from '../src/services/storage';
import { useLocationEnergyTariff, buildSparklinePath } from '../src/services/energyTicker';
import { COLORS } from '../src/theme/colors';

const CHART_WIDTH = Dimensions.get('window').width - 76;
const CHART_HEIGHT = 175;

export default function EnergyTickerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, farm, crop, ruleRecommendation, language } = useFarmerData();
  const isMegaLift =
    session?.schemeName?.toLowerCase().includes('mega') ||
    session?.associatedSchemeId?.toLowerCase().includes('mega');
  const ticker = useLocationEnergyTariff({
    district: session?.district,
    plotAreaAcres: farm?.totalAreaAcres,
    cropId: crop?.cropId,
    cropName: crop?.cropName,
    grossRequirementM3: ruleRecommendation?.estimatedWaterRequirementM3 ?? null,
    isMegaLiftScheme: isMegaLift,
  });
  const [range, setRange] = useState<'LIVE' | 'TODAY' | 'SLABS'>('LIVE');

  const isOdia = language === 'or';
  const isUp = ticker.deltaRate > 0;
  // In electricity tariff context, high spike is coral/amber warning; low drop is green saving
  const trendColor = ticker.isHighTariff ? '#D9534F' : '#23865A';

  const pulseScale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(pulseScale, { toValue: 1.04, duration: 180, useNativeDriver: true }),
      Animated.timing(pulseScale, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [ticker.ratePerUnit, pulseScale]);

  const linePath = buildSparklinePath(ticker.history, CHART_WIDTH, CHART_HEIGHT, 10);
  const areaPath = linePath
    ? `${linePath} L ${(CHART_WIDTH - 10).toFixed(1)} ${CHART_HEIGHT - 4} L 10 ${CHART_HEIGHT - 4} Z`
    : '';

  const flatBaselineBill = Number((ticker.unitsConsumed * ticker.highRate).toFixed(2));
  const estSavings = ticker.savingsInr > 0 ? ticker.savingsInr : Math.max(0, Number((flatBaselineBill - ticker.estimatedBillInr).toFixed(2)));

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 24) + 6 }]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Top Header */}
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
            {isOdia ? 'ବିଦ୍ୟୁତ ଦର ଓ ଜଳସେଚନ ଖର୍ଚ୍ଚ' : 'Location Power & Water Cost'}
          </Text>
          <Text style={styles.pageSub}>
            {ticker.discom} ({session?.district || 'Odisha'}) • {ticker.tariffOrderRef}
          </Text>
        </View>
        <View style={styles.liveChip}>
          <View style={styles.liveDot} />
          <Text style={styles.liveChipText}>{ticker.discom} OERC</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 24) + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Stock-Ticker Style Price & Bill Card */}
        <View style={styles.card}>
          <View style={styles.priceHeaderRow}>
            <View>
              <Text style={styles.symbolLabel}>{ticker.discom} AGRI TARIFF • ₹ / UNIT</Text>
              <Animated.Text style={[styles.hugePrice, { transform: [{ scale: pulseScale }] }]}>
                ₹{ticker.ratePerUnit.toFixed(2)}
              </Animated.Text>
            </View>

            <View style={[styles.deltaBadge, { backgroundColor: isUp ? '#FDEEE9' : '#E0F2E9' }]}>
              {isUp ? (
                <TrendingUp size={16} color="#D9534F" />
              ) : (
                <TrendingDown size={16} color="#23865A" />
              )}
              <Text style={[styles.deltaText, { color: isUp ? '#D9534F' : '#23865A' }]}>
                {isUp ? '+' : ''}
                {ticker.deltaRate.toFixed(2)} ({isUp ? '+' : ''}
                {ticker.deltaPercent}%)
              </Text>
            </View>
          </View>

          <Text style={styles.tickTimestamp}>
            {isOdia ? 'ଅପଡେଟ୍:' : 'Evaluated:'} {ticker.timestamp} IST •{' '}
            {ticker.isSolarHours
              ? isOdia
                ? `ସୌର ସଞ୍ଚୟ ସମୟ (${ticker.recommendedWindow})`
                : `Solar Saver Window (${ticker.recommendedWindow})`
              : ticker.isHighTariff
              ? isOdia
                ? 'ପିକ୍ ଦର ସମୟ'
                : 'Peak Tariff Window'
              : isOdia
              ? 'ମାନକ OERC କୃଷି ଦର'
              : 'Standard OERC Ag Tariff'}
          </Text>

          {/* Animated SVG Stock-Market Line Graph */}
          <View style={styles.chartBox}>
            <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
              <Defs>
                <LinearGradient id="tickerFill" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={trendColor} stopOpacity="0.28" />
                  <Stop offset="100%" stopColor={trendColor} stopOpacity="0.01" />
                </LinearGradient>
              </Defs>

              {/* Horizontal Grid Lines */}
              <Line x1="10" y1="35" x2={CHART_WIDTH - 10} y2="35" stroke="#EAE6DC" strokeDasharray="4 4" />
              <Line x1="10" y1="90" x2={CHART_WIDTH - 10} y2="90" stroke="#EAE6DC" strokeDasharray="4 4" />
              <Line x1="10" y1="145" x2={CHART_WIDTH - 10} y2="145" stroke="#EAE6DC" strokeDasharray="4 4" />

              {areaPath ? <Path d={areaPath} fill="url(#tickerFill)" /> : null}
              {linePath ? (
                <Path
                  d={linePath}
                  fill="none"
                  stroke={trendColor}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}

              {/* Live End Marker Dot */}
              <Circle
                cx={CHART_WIDTH - 10}
                cy={
                  CHART_HEIGHT -
                  10 -
                  ((ticker.ratePerUnit - Math.min(...ticker.history)) /
                    Math.max(0.25, Math.max(...ticker.history) - Math.min(...ticker.history))) *
                    (CHART_HEIGHT - 20)
                }
                r={5.5}
                fill={trendColor}
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            </Svg>
          </View>

          {/* Range Tabs */}
          <View style={styles.rangeRow}>
            {(['LIVE', 'TODAY', 'SLABS'] as const).map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[styles.rangeChip, range === tab && styles.rangeChipActive]}
                onPress={() => setRange(tab)}
              >
                <Text style={[styles.rangeText, range === tab && styles.rangeTextActive]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* High / Low & Live Bill Stats Grid */}
        <View style={styles.gridRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>LT AG STANDARD (OERC)</Text>
            <Text style={[styles.statVal, { color: COLORS.textPrimary }]}>
              ₹{ticker.standardRatePerUnit.toFixed(2)}
            </Text>
            <Text style={styles.statSub}>per kWh (₹0.10 prompt rebate)</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>SOLAR WINDOW (08–16)</Text>
            <Text style={[styles.statVal, { color: '#23865A' }]}>
              ₹{ticker.solarWindowRate.toFixed(2)}
            </Text>
            <Text style={styles.statSub}>optimal {ticker.recommendedWindow}</Text>
          </View>
        </View>

        <View style={styles.gridRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>
              {isOdia ? 'ଆନୁମାନିକ ଶକ୍ତି (kWh)' : 'EST. IRRIGATION POWER'}
            </Text>
            <Text style={styles.statVal}>{ticker.unitsConsumed.toFixed(1)} kWh</Text>
            <Text style={styles.statSub}>
              DoWR Water Fee: ₹{ticker.dowrWaterFeeInr.toFixed(0)}/yr
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>
              {isOdia ? 'ଆନୁମାନିକ ବିଲ୍ + ସଞ୍ଚୟ' : 'EST. POWER + WATER COST'}
            </Text>
            <Text style={[styles.statVal, { color: COLORS.primary }]}>
              ₹{ticker.estimatedBillInr.toFixed(0)} + ₹{ticker.dowrWaterFeeInr.toFixed(0)}
            </Text>
            <Text style={[styles.statSub, { color: '#23865A', fontWeight: '700' }]}>
              Save ₹{estSavings.toFixed(0)} in Solar window
            </Text>
          </View>
        </View>

        {/* OERC FY 2026-27 Tariff & DoWR Rate Card */}
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <Zap size={18} color={COLORS.primary} />
            <Text style={[styles.sectionTitle, { marginLeft: 8, marginBottom: 0 }]}>
              {isOdia
                ? 'OERC ୨୦୨୬-୨୭ ବିଦ୍ୟୁତ ଓ DoWR ଜଳ ଦର'
                : 'OERC FY 2026-27 & DoWR Cost Schedule'}
            </Text>
          </View>

          <View style={styles.slabRow}>
            <Text style={styles.slabTime}>LT Irrigation / Pumping (Sl. 3)</Text>
            <Text style={[styles.slabRate, { color: '#23865A' }]}>₹1.50/kWh (₹1.40 prompt)</Text>
          </View>
          <View style={styles.slabRow}>
            <Text style={styles.slabTime}>HT Lift Irrigation (Sl. 15)</Text>
            <Text style={styles.slabRate}>₹1.40/kVAh</Text>
          </View>
          <View style={styles.slabRow}>
            <Text style={styles.slabTime}>Mega Lift Solar (08:00–16:00)</Text>
            <Text style={[styles.slabRate, { color: '#23865A' }]}>₹2.00/kVAh ToD Rebate</Text>
          </View>
          <View style={[styles.slabRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.slabTime}>DoWR Gazette No. 494 Water Rate</Text>
            <Text style={styles.slabRate}>₹{ticker.dowrWaterFeeInr.toFixed(0)}/yr for plot</Text>
          </View>

          <View style={styles.protoBanner}>
            <Text style={styles.protoText}>
              ℹ️ Computed offline from {ticker.discomName} OERC FY 2026-27 order and Odisha DoWR Gazette Tables 10.3/10.4 for {session?.district || 'your district'}.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.appealBtn}
            onPress={() => router.push('/(tabs)/irrigation?mode=ticket')}
            activeOpacity={0.85}
          >
            <Text style={styles.appealBtnText}>
              🎫 {isOdia ? 'ବିଦ୍ୟୁତ / ବିଲ୍ ଟିକେଟ୍ ଉଠାନ୍ତୁ →' : 'Raise Electricity / Tariff Appeal Ticket →'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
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
  pageTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pageSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2E9',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#23865A',
    marginRight: 5,
  },
  liveChipText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#123D2C',
  },
  scroll: {
    paddingHorizontal: 18,
    paddingTop: 6,
    gap: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  priceHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  symbolLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 0.5,
  },
  hugePrice: {
    fontSize: 38,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  deltaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 5,
  },
  deltaText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tickTimestamp: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 14,
  },
  chartBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF9F4',
    borderRadius: 18,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#EFECE1',
  },
  rangeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  rangeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#F6F4EB',
    alignItems: 'center',
  },
  rangeChipActive: {
    backgroundColor: COLORS.primary,
  },
  rangeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  rangeTextActive: {
    color: '#FFFFFF',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 0.3,
  },
  statVal: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  statSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  slabRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE0',
  },
  slabTime: {
    fontSize: 13,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  slabRate: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  protoBanner: {
    backgroundColor: '#F6F4EB',
    borderRadius: 12,
    padding: 10,
    marginTop: 10,
  },
  protoText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  appealBtn: {
    backgroundColor: '#1E231C',
    borderRadius: 18,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 12,
  },
  appealBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

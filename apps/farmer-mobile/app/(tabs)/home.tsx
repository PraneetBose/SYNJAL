import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import Svg, { Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { useFarmerData } from '../../src/services/storage';
import { COLORS } from '../../src/theme/colors';
import { getFormattedCurrentDate, getTimeGreeting } from '../../src/theme/i18n';
import { useLocationEnergyTariff, buildSparklinePath } from '../../src/services/energyTicker';
import { formatSensorAge } from '../../src/services/soilSensorService';

interface DaySchedule {
  date: Date;
  dayName: string;
  dayNum: number;
  monthName: string;
  isToday: boolean;
  hasIrrigation: boolean;
  hasRain: boolean;
  pumpWindow: string;
  waterNeed: string;
  weatherOutlook: string;
  tasks: string[];
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    session,
    farm,
    crop,
    weather,
    liveWeather,
    satellite,
    requests,
    notifications,
    language,
    t,
    soilReading,
    isSoilLive,
    pairedSoilDeviceId,
    updatePairedSoilDevice,
    refreshSoilReading: refreshSoil,
    ruleRecommendation,
    recommendationExplanation,
    submitIrrigationRequest,
    updateFarmCoordinates,
  } = useFarmerData();

  const isOdia = language === 'or';
  const hasUnread = notifications.some((n) => !n.read);

  // Location-based OERC FY 2026-27 DISCOM Tariff & DoWR Irrigation Cost Calculator
  const isMegaLiftScheme =
    session?.schemeName?.toLowerCase().includes('mega') ||
    session?.associatedSchemeId?.toLowerCase().includes('mega');
  const ticker = useLocationEnergyTariff({
    district: session?.district,
    plotAreaAcres: farm?.totalAreaAcres,
    cropId: crop?.cropId,
    cropName: crop?.cropName,
    grossRequirementM3: ruleRecommendation?.estimatedWaterRequirementM3 ?? null,
    isMegaLiftScheme,
  });
  const tickerPulse = useRef(new Animated.Value(1)).current;

  const [sensorModalVisible, setSensorModalVisible] = useState(false);
  const [deviceIdInput, setDeviceIdInput] = useState('ESP32-SOIL-01');
  const displaySoilPct = soilReading ? soilReading.moisturePercent : 29;
  const isDrySoil = soilReading ? soilReading.isDryAlert || soilReading.moisturePercent < 30 : false;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(tickerPulse, { toValue: 1.05, duration: 160, useNativeDriver: true }),
      Animated.timing(tickerPulse, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [ticker.ratePerUnit, tickerPulse]);

  const tickerUp = ticker.deltaRate >= 0;
  const tickerTrendColor = ticker.isHighTariff ? '#D9534F' : '#23865A';
  const miniLinePath = buildSparklinePath(ticker.history, 126, 42, 4);
  const miniAreaPath = miniLinePath ? `${miniLinePath} L 122 40 L 4 40 Z` : '';

  // Modal State for Water Request
  const [modalVisible, setModalVisible] = useState(false);
  const [requestedHours, setRequestedHours] = useState('4');
  const [urgency, setUrgency] = useState<'routine' | 'urgent' | 'critical'>('routine');
  const [notes, setNotes] = useState('');

  // Live GPS Location State — defaults to farmer's own registered village/block/district
  const [locationLoading, setLocationLoading] = useState(true);
  const [gpsData, setGpsData] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number | null;
    village: string;
    block: string;
    district: string;
    source: 'live_gps' | 'registered_farm';
  }>({
    latitude: farm?.coordinates?.latitude ?? 20.9517,
    longitude: farm?.coordinates?.longitude ?? 85.0985,
    accuracy: null,
    village: session?.village || '',
    block: session?.block || '',
    district: session?.district || '',
    source: 'registered_farm',
  });

  // Sync GPS card labels if session changes (e.g. login/switch user)
  useEffect(() => {
    setGpsData((prev) => ({
      ...prev,
      latitude: farm?.coordinates?.latitude ?? prev.latitude,
      longitude: farm?.coordinates?.longitude ?? prev.longitude,
      village: prev.source === 'live_gps' ? prev.village : (session?.village || ''),
      block: prev.source === 'live_gps' ? prev.block : (session?.block || ''),
      district: prev.source === 'live_gps' ? prev.district : (session?.district || ''),
    }));
  }, [session?.farmerId, session?.village, session?.block, session?.district]);

  const fetchLiveLocation = async () => {
    setLocationLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationLoading(false);
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      let detectedVillage = session?.village || 'Detected Plot';
      let detectedBlock = session?.block || '';
      let detectedDistrict = session?.district || '';

      try {
        const reverseGeocode = await Location.reverseGeocodeAsync({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });

        if (reverseGeocode && reverseGeocode.length > 0) {
          const g = reverseGeocode[0];
          detectedVillage = g.name || g.street || g.subregion || detectedVillage;
          detectedBlock = g.subregion || g.district || detectedBlock;
          detectedDistrict = g.district || g.region || detectedDistrict;
        }
      } catch {
        // Reverse geocoding fallback to registered location
      }

      const lat = Number(position.coords.latitude.toFixed(4));
      const lng = Number(position.coords.longitude.toFixed(4));

      setGpsData({
        latitude: lat,
        longitude: lng,
        accuracy: position.coords.accuracy ? Math.round(position.coords.accuracy) : 6,
        village: detectedVillage,
        block: detectedBlock,
        district: detectedDistrict,
        source: 'live_gps',
      });
      updateFarmCoordinates(lat, lng, detectedVillage);
    } catch (err) {
      console.log('Location request error:', err);
    } finally {
      setLocationLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveLocation();
  }, []);

  // Generate 14-day dynamic interactive calendar
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  const daysList: DaySchedule[] = React.useMemo(() => {
    const list: DaySchedule[] = [];
    const today = new Date();
    const dayNamesEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayNamesOr = ['ରବି', 'ସୋମ', 'ମଙ୍ଗଳ', 'ବୁଧ', 'ଗୁରୁ', 'ଶୁକ୍ର', 'ଶନି'];
    const monthNamesEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthNamesOr = ['ଜାନୁ', 'ଫେବୃ', 'ମାର୍ଚ୍ଚ', 'ଅପ୍ରେଲ', 'ମେ', 'ଜୁନ', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେ', 'ଅକ୍ଟୋ', 'ନଭେ', 'ଡିସେ'];

    for (let i = 0; i < 14; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);

      const hasIrrigation = i === 0 || i === 2 || i === 5 || i === 8 || i === 12;
      const hasRain = i === 3 || i === 4;

      let pumpWindow = isOdia
        ? 'ସନ୍ଧ୍ୟା ୫:୩୦ ରୁ ରାତି ୯:୩୦ (୪.୦ ଘଣ୍ଟା - ମାଇନର-୪ ଖୋଲା)'
        : 'Evening 17:30 - 21:30 IST (4.0 hrs - Minor-4 Gate)';

      if (!hasIrrigation) {
        pumpWindow = isOdia
          ? 'କେନାଲ ବିଶ୍ରାମ ଦିବସ (ପର୍ଯ୍ୟାୟଭିତ୍ତିକ ଜଳ ବଣ୍ଟନ)'
          : 'Canal Rest Day (Rotational Water Sharing Cycle)';
      }
      if (hasRain) {
        pumpWindow = isOdia
          ? 'ବର୍ଷା ସତର୍କତା: ବର୍ଷା ଯୋଗୁଁ ପମ୍ପିଂ ସ୍ଥଗିତ ରହିବ'
          : 'Rain Pause: Pumping suspended automatically';
      }

      const depthMm = crop?.recommendedDepthMm || 40;
      const stageLabel = crop?.currentStageName || (isOdia ? 'ବୃଦ୍ଧି ପର୍ଯ୍ୟାୟ' : 'Active Growth Stage');
      const waterNeed = isOdia
        ? `${depthMm} ମିମି ଆବଶ୍ୟକ ଜଳ ଗଭୀରତା (${stageLabel})`
        : `${depthMm} mm Target Depth (${stageLabel})`;

      const weatherOutlook = hasRain
        ? (isOdia ? '୧୨ ମିମି ବର୍ଷା ସମ୍ଭାବନା, ସର୍ବାଧିକ ୨୮°C' : '12 mm Rain Expected, Max 28°C, Humidity 84%')
        : (isOdia ? 'ଶୁଖିଲା ପାଗ, ସର୍ବାଧିକ ୩୧°C, ଆର୍ଦ୍ରତା ୩୧%' : 'Dry Conditions, Max 31°C, Humidity 31%, Wind 4 m/s');

      const tasks = hasIrrigation
        ? [
          isOdia ? 'ସନ୍ଧ୍ୟା ୫:୨୫ରେ ମାଇନର-୪ ଇନଲେଟ ଗେଟ ଯାଞ୍ଚ କରନ୍ତୁ' : 'Inspect Minor-4 inlet gate clearance at 17:25 IST',
          isOdia ? 'ଜମିରେ ୩-୫ ସେମି ଜଳ ସ୍ତର ବଜାୟ ରଖନ୍ତୁ' : 'Maintain 3-5 cm standing water layer in plot',
          isOdia ? 'ହିଡ଼ରେ କୌଣସି ଜଳ ନିଷ୍କାସନ ଫାଟ ଅଛି କି ନାହିଁ ଦେଖନ୍ତୁ' : 'Check tail-end field bunds for leaks',
        ]
        : hasRain
          ? [
            isOdia ? 'ବର୍ଷା ଜଳ ସଂରକ୍ଷଣ ପାଇଁ ହିଡ଼କୁ ସୁଦୃଢ଼ କରନ୍ତୁ' : 'Strengthen field bunds to conserve rainwater',
            isOdia ? 'ଅତିରିକ୍ତ ଜଳ ନିଷ୍କାସନ ନାଳି ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ' : 'Clear field drainage outlets for runoff control',
          ]
          : [
            isOdia ? 'ମାଟିର ଆର୍ଦ୍ରତା ଯାଞ୍ଚ କରନ୍ତୁ' : 'Monitor root-zone soil moisture level',
            isOdia ? 'ଆବଶ୍ୟକୀୟ ସାର ପ୍ରୟୋଗ କରନ୍ତୁ' : 'Top-dress nitrogen/potash per Odisha crop calendar',
          ];

      list.push({
        date: d,
        dayName: isOdia ? dayNamesOr[d.getDay()] : dayNamesEn[d.getDay()],
        dayNum: d.getDate(),
        monthName: isOdia ? monthNamesOr[d.getMonth()] : monthNamesEn[d.getMonth()],
        isToday: i === 0,
        hasIrrigation,
        hasRain,
        pumpWindow,
        waterNeed,
        weatherOutlook,
        tasks,
      });
    }
    return list;
  }, [isOdia, crop?.recommendedDepthMm, crop?.currentStageName]);

  const selectedDay = daysList[selectedDayIndex] || daysList[0];

  const firstName = session?.fullName ? session.fullName.split(' ')[0] : 'Farmer';

  const handleApplyIrrigation = () => {
    const hours = parseFloat(requestedHours);
    if (isNaN(hours) || hours <= 0) {
      Alert.alert(isOdia ? 'ଅବୈଧ ଇନପୁଟ' : 'Invalid Input', isOdia ? 'ଦୟାକରି ୧ ରୁ ୧୨ ମଧ୍ୟରେ ଘଣ୍ଟା ଚୟନ କରନ୍ତୁ' : 'Please enter valid hours between 1 and 12.');
      return;
    }
    submitIrrigationRequest(hours, urgency, notes);
    setModalVisible(false);
    setNotes('');
    Alert.alert(
      isOdia ? 'ଆବେଦନ ଦାଖଲ ହୋଇଛି' : 'Request Submitted',
      isOdia
        ? `ଆପଣଙ୍କର ${hours} ଘଣ୍ଟାର ଜଳସେଚନ ଆବେଦନ ସହକାରୀ ଯନ୍ତ୍ରୀଙ୍କ ନିକଟକୁ ପଠାଯାଇଛି।`
        : `Your request for ${hours} hours of irrigation has been submitted to the Assistant Engineer.`
    );
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 24) + 6 }]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* TOP NAVIGATION BAR (Phenomenon Studio Layout) */}
      <View style={styles.topBar}>
        <View style={styles.brandIconCircle}>
          <Text style={{ fontSize: 20 }}>🌱</Text>
        </View>

        <View style={styles.topRightActions}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => router.push('/notifications')}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: 18 }}>🔔</Text>
            {hasUnread && <View style={styles.badgeDot} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.avatarButton}
            onPress={() => router.push('/(tabs)/profile')}
            activeOpacity={0.8}
          >
            <View style={styles.avatarCircle}>
              <Text style={{ fontSize: 16 }}>🧑‍🌾</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 155 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* GREETING SECTION */}
        <View style={styles.greetingSection}>
          <Text style={styles.greetingTitle}>
            {getTimeGreeting(language)} {firstName}
          </Text>
          <Text style={styles.greetingDate}>{getFormattedCurrentDate(language)}</Text>
        </View>

        {/* CARD 0: LIVE GPS FIELD LOCATION & COMMAND STATUS CARD */}
        <View style={styles.whiteCard}>
          <View style={styles.cardHeader}>
            <View style={styles.indicatorTitleRow}>
              <View style={[styles.greenDot, { backgroundColor: '#23865A' }]} />
              <Text style={styles.cardHeaderLabel}>
                {isOdia ? 'ବାସ୍ତବିକ GPS କ୍ଷେତ ଅବସ୍ଥିତି ଓ କମାଣ୍ଡ' : 'Live Field GPS & Canal Command'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={fetchLiveLocation}
              disabled={locationLoading}
              style={styles.refreshGpsBtn}
              activeOpacity={0.7}
            >
              {locationLoading ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Text style={styles.refreshGpsText}>{isOdia ? '🔄 ସତେଜ କରନ୍ତୁ' : '🔄 Refresh'}</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.gpsRow}>
            <View style={styles.coordsBadge}>
              <Text style={styles.coordsText}>
                📍 {gpsData.latitude}° N, {gpsData.longitude}° E
              </Text>
            </View>
            {gpsData.accuracy && (
              <View style={styles.accuracyBadge}>
                <Text style={styles.accuracyText}>±{gpsData.accuracy}m</Text>
              </View>
            )}
          </View>

          <Text style={styles.locationDetailTitle}>
            {[gpsData.village, gpsData.block].filter(Boolean).join(', ') || (isOdia ? 'ଅବସ୍ଥିତି ଚିହ୍ନଟ ହେଉଛି...' : 'Locating farm...')}
          </Text>
          <Text style={styles.locationDetailSub}>
            {isOdia
              ? `ଜିଲ୍ଲା: ${gpsData.district || session?.district || '-'} • ଯୋଜନା: ${session?.schemeName || '-'}`
              : `District: ${gpsData.district || session?.district || '-'} • Scheme: ${session?.schemeName || '-'}`}
          </Text>

          <View style={styles.canalStatusPill}>
            <Text style={styles.canalStatusText}>
              {isOdia
                ? '✅ କେନାଲ ଆଉଟଲେଟ୍: ମାଇନର-୪ ତଳିଆ କ୍ଷେତ • ସେଣ୍ଟିନେଲ-୨ ଗ୍ରୀଡ୍ ସଂଯୋଗ'
                : '✅ Canal Outlet: Minor-4 Tail Reach • Odisha Spatial Grid Connected'}
            </Text>
          </View>
        </View>

        {/* CARD 1: HUMIDITY LEVEL (Matches Reference Image) */}
        <View style={styles.whiteCard}>
          <View style={styles.cardHeader}>
            <View style={styles.indicatorTitleRow}>
              <View style={styles.greenDot} />
              <Text style={styles.cardHeaderLabel}>{t.humidityLevel}</Text>
            </View>
            <Text style={styles.menuDots}>•••</Text>
          </View>

          <View style={styles.humidityDataRow}>
            <Text style={styles.hugeStatNumber}>
              {weather.forecast[0]?.humidityPercent ?? '--'}%
            </Text>

            {/* Mini Histogram Bars */}
            <View style={styles.miniHistogram}>
              <View style={[styles.bar, { height: 16 }]} />
              <View style={[styles.bar, { height: 26 }]} />
              <View style={[styles.bar, { height: 20 }]} />
              <View style={[styles.bar, styles.barActive, { height: 34 }]} />
              <View style={[styles.bar, { height: 24 }]} />
              <View style={[styles.bar, { height: 30 }]} />
            </View>
          </View>

          {/* Three Stat Pills (Synced with Open-Meteo when live) */}
          <View style={styles.statPillsRow}>
            <View style={[styles.statPill, { backgroundColor: COLORS.badgePeach }]}>
              <Text style={styles.statPillText}>
                🌡️ {weather.forecast[0]?.maxTempC ?? '--'}°C
              </Text>
            </View>

            <View style={[styles.statPill, { backgroundColor: COLORS.badgeBlue }]}>
              <Text style={styles.statPillText}>
                🌧️ {weather.forecast[0]?.rainfallMm ?? 0} mm
              </Text>
            </View>

            <View style={[styles.statPill, { backgroundColor: COLORS.badgeGreen }]}>
              <Text style={styles.statPillText}>
                💨 {weather.forecast[0]?.windSpeedKmh ?? '--'} km/h
              </Text>
            </View>
          </View>
          {liveWeather.status === 'live' && liveWeather.todayEt0MmPerDay !== null ? (
            <Text style={{ fontSize: 11, color: '#23865A', fontWeight: '600', marginTop: 8 }}>
              ✓ Open-Meteo Live ({gpsData.district || session?.district}) • ET0:{' '}
              {liveWeather.todayEt0MmPerDay} mm/day
            </Text>
          ) : (
            <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 8 }}>
              {liveWeather.status === 'loading'
                ? 'Syncing Open-Meteo plot weather...'
                : 'Offline mode — weather forecast sync pending'}
            </Text>
          )}
        </View>

        {/* COMPACT WATER INTELLIGENCE (SMART WATER & ENERGY ADVISOR) CARD */}
        {ruleRecommendation && recommendationExplanation ? (
          <View style={styles.ruleCard}>
            <View style={styles.ruleHeaderRow}>
              <View style={styles.ruleTagPill}>
                <Text style={styles.ruleTagText}>
                  {isOdia ? 'ଜଳ ବୁଦ୍ଧିମତ୍ତା ପରାମର୍ଶ' : 'WATER INTELLIGENCE'}
                </Text>
              </View>
              <View
                style={[
                  styles.ruleStatusChip,
                  ruleRecommendation.decision === 'IRRIGATION_REQUIRED'
                    ? { backgroundColor: '#FDEEE9' }
                    : ruleRecommendation.decision === 'NO_IRRIGATION_REQUIRED'
                      ? { backgroundColor: '#E0F2E9' }
                      : { backgroundColor: '#FFF4E0' },
                ]}
              >
                <Text
                  style={[
                    styles.ruleStatusText,
                    ruleRecommendation.decision === 'IRRIGATION_REQUIRED'
                      ? { color: '#B83B2B' }
                      : ruleRecommendation.decision === 'NO_IRRIGATION_REQUIRED'
                        ? { color: '#1A6B46' }
                        : { color: '#8A5218' },
                  ]}
                >
                  {ruleRecommendation.decision.replace(/_/g, ' ')}
                </Text>
              </View>
            </View>

            <Text style={styles.ruleHeadline}>
              {isOdia ? recommendationExplanation.or.headline : recommendationExplanation.en.headline}
            </Text>
            <Text style={styles.ruleSummary}>
              {isOdia ? recommendationExplanation.or.summary : recommendationExplanation.en.summary}
            </Text>

            <View style={styles.ruleMetricsRow}>
              <View style={styles.ruleMetricBox}>
                <Text style={styles.ruleMetricLabel}>{isOdia ? 'ମାଟି ଆର୍ଦ୍ରତା' : 'SOIL MOISTURE'}</Text>
                <Text style={styles.ruleMetricVal}>
                  {soilReading ? `${soilReading.moisturePercent}%` : 'Unavailable'}
                </Text>
              </View>
              <View style={styles.ruleMetricBox}>
                <Text style={styles.ruleMetricLabel}>{isOdia ? 'ବର୍ଷା' : 'RAINFALL'}</Text>
                <Text style={styles.ruleMetricVal}>
                  {liveWeather.status === 'live'
                    ? `${liveWeather.recentRainfallMm ?? 0} mm`
                    : 'Offline'}
                </Text>
              </View>
              <View style={styles.ruleMetricBox}>
                <Text style={styles.ruleMetricLabel}>{isOdia ? 'ଆବଶ୍ୟକ ଜଳ' : 'WATER NEED'}</Text>
                <Text style={styles.ruleMetricVal}>
                  {ruleRecommendation.estimatedWaterRequirementM3 !== null
                    ? `${ruleRecommendation.estimatedWaterRequirementM3} m³`
                    : '—'}
                </Text>
              </View>
            </View>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 6,
              }}
            >
              <Text style={[styles.ruleAdvisoryNote, { flex: 1, marginTop: 0 }]}>
                {isOdia
                  ? 'ପରାମର୍ଶ ମାତ୍ର — ଅଧିକାରୀଙ୍କ ଅନୁମୋଦନ ଆବଶ୍ୟକ।'
                  : 'Advisory only — approval required.'}
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/water-advisor')}
                activeOpacity={0.8}
                style={{
                  backgroundColor: '#EAF2E2',
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 12,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.primary }}>
                  {isOdia ? 'ବିବରଣୀ ଦେଖନ୍ତୁ →' : 'View Details →'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* CARD 2: ACTION CARD (+ Irrigate this evening - Matches Reference Image) */}
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.9}
        >
          <View style={styles.actionCardHeader}>
            <Text style={styles.actionCardTitle}>{t.irrigateActionTitle}</Text>
            <Text style={styles.actionMenuDots}>•••</Text>
          </View>
          <Text style={styles.actionCardSubtitle}>{t.irrigateActionSubtitle}</Text>
        </TouchableOpacity>

        {/* TICKET RAISE & LIVE STATUS BAR */}
        <View style={styles.ticketQuickRow}>
          <TouchableOpacity
            style={styles.ticketQuickCard}
            onPress={() => router.push('/(tabs)/irrigation?mode=ticket')}
            activeOpacity={0.85}
          >
            <Text style={styles.ticketQuickIcon}>🎫</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.ticketQuickTitle}>
                {isOdia ? 'ଟିକେଟ୍ ଉଠାନ୍ତୁ' : 'Raise Ticket'}
              </Text>
              <Text style={styles.ticketQuickSub}>
                {isOdia ? 'ବିଦ୍ୟୁତ / ପମ୍ପ ଅଭିଯୋଗ' : 'Electricity / Pump help'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.ticketQuickCard}
            onPress={() => router.push('/request-status')}
            activeOpacity={0.85}
          >
            <Text style={styles.ticketQuickIcon}>📋</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.ticketQuickTitle}>
                {isOdia ? 'ଲାଇଭ୍ ସ୍ଥିତି' : 'Ticket Status'}
              </Text>
              <Text style={styles.ticketQuickSub}>
                {requests.length > 0
                  ? isOdia
                    ? `${requests.length} ଟି ଆବେଦନ ଦେଖନ୍ତୁ`
                    : `${requests.length} tracked • Live sync`
                  : isOdia
                    ? 'ସ୍ଥିତି ଟ୍ରାକ୍ କରନ୍ତୁ'
                    : 'Track approvals & SLA'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* 1x1 SQUARE TILE ROW: LIVE ELECTRIC UNIT TICKER + CROP PULSE */}
        <View style={styles.oneByOneRow}>
          {/* LEFT 1x1 TILE: ANIMATED STOCK-STYLE ELECTRIC UNIT & BILL TICKER */}
          <TouchableOpacity
            style={styles.oneByOneTile}
            onPress={() => router.push('/energy-ticker')}
            activeOpacity={0.88}
          >
            <View style={styles.tileTopRow}>
              <View style={styles.tileLiveTag}>
                <View style={[styles.tileLiveDot, { backgroundColor: tickerTrendColor }]} />
                <Text style={styles.tileLiveLabel}>
                  {ticker.discom}
                </Text>
              </View>
              <View
                style={[
                  styles.tileDeltaPill,
                  { backgroundColor: tickerUp ? '#FDEEE9' : '#E0F2E9' },
                ]}
              >
                <Text
                  style={[
                    styles.tileDeltaText,
                    { color: tickerUp ? '#D9534F' : '#23865A' },
                  ]}
                >
                  {tickerUp ? '▲' : '▼'} {Math.abs(ticker.deltaRate).toFixed(2)}
                </Text>
              </View>
            </View>

            <Animated.Text
              style={[styles.tileBigPrice, { transform: [{ scale: tickerPulse }] }]}
            >
              ₹{ticker.ratePerUnit.toFixed(2)}
              <Text style={styles.tileUnitSuffix}>/u</Text>
            </Animated.Text>

            {/* Stock-Style Animated Sparkline */}
            <View style={styles.tileSparklineBox}>
              <Svg width={126} height={42}>
                <Defs>
                  <LinearGradient id="miniGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor={tickerTrendColor} stopOpacity="0.28" />
                    <Stop offset="100%" stopColor={tickerTrendColor} stopOpacity="0.02" />
                  </LinearGradient>
                </Defs>
                {miniAreaPath ? <Path d={miniAreaPath} fill="url(#miniGrad)" /> : null}
                {miniLinePath ? (
                  <Path
                    d={miniLinePath}
                    fill="none"
                    stroke={tickerTrendColor}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                  />
                ) : null}
                <Circle
                  cx={122}
                  cy={
                    42 -
                    4 -
                    ((ticker.ratePerUnit - Math.min(...ticker.history)) /
                      Math.max(0.25, Math.max(...ticker.history) - Math.min(...ticker.history))) *
                    34
                  }
                  r={3.5}
                  fill={tickerTrendColor}
                />
              </Svg>
            </View>

            <View style={styles.tileBottomMeta}>
              <Text style={styles.tileHiLo}>
                Sol:{ticker.lowRate.toFixed(1)} Ag:{ticker.highRate.toFixed(1)}
              </Text>
              <Text style={styles.tileBillText}>₹{ticker.estimatedBillInr.toFixed(0)} pwr</Text>
            </View>
          </TouchableOpacity>

          {/* RIGHT 1x1 TILE: CROP STAGE & WATER TARGET */}
          <TouchableOpacity
            style={styles.oneByOneTile}
            onPress={() => router.push('/(tabs)/farm')}
            activeOpacity={0.88}
          >
            <View style={styles.tileTopRow}>
              <View style={styles.tileLiveTag}>
                <Text style={{ fontSize: 12, marginRight: 4 }}>🌾</Text>
                <Text style={styles.tileLiveLabel}>
                  {isOdia ? 'ଫସଲ' : 'MY CROP'}
                </Text>
              </View>
              <View style={[styles.tileDeltaPill, { backgroundColor: '#EAF2E2' }]}>
                <Text style={[styles.tileDeltaText, { color: COLORS.primary }]}>
                  {isOdia ? `ଦିନ ${crop?.currentStageDay || 1}` : `Day ${crop?.currentStageDay || 1}`}
                </Text>
              </View>
            </View>

            <Text style={styles.tileCropTitle} numberOfLines={2}>
              {crop?.cropName || '-'}
            </Text>
            <Text style={styles.tileCropStage} numberOfLines={2}>
              {crop?.currentStageName || '-'}
            </Text>

            <View style={styles.tileDepthBox}>
              <Text style={styles.tileDepthLabel}>
                {isOdia ? 'ଆବଶ୍ୟକ ଜଳ' : 'Target Depth'}
              </Text>
              <Text style={styles.tileDepthVal}>{crop?.recommendedDepthMm || 40} mm</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* CARD 3: LIVE SOIL MOISTURE GAUGE CARD (ESP32 Hardware + Sentinel-2 Fallback) */}
        <View style={styles.whiteCard}>
          <View style={styles.cardHeader}>
            <View style={styles.indicatorTitleRow}>
              <Text style={{ fontSize: 16, marginRight: 6 }}>🌱</Text>
              <Text style={styles.cardHeaderLabel}>{t.soilMoistureTitle}</Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setDeviceIdInput(pairedSoilDeviceId);
                setSensorModalVisible(true);
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.menuDots}>•••</Text>
            </TouchableOpacity>
          </View>

          {/* Scale Labels */}
          <View style={styles.gaugeScaleRow}>
            <Text style={styles.scaleLabel}>0%</Text>
            <Text style={styles.scaleLabel}>25%</Text>
            <Text
              style={[
                styles.scaleLabel,
                styles.scaleLabelActive,
                isDrySoil && { color: '#C0392B' },
              ]}
            >
              {displaySoilPct}%
            </Text>
            <Text style={styles.scaleLabel}>75%</Text>
            <Text style={styles.scaleLabel}>100%</Text>
          </View>

          {/* Dynamic Indicator Line with Distribution Bars */}
          <View style={styles.gaugeGraphicContainer}>
            <View style={styles.gaugeBarBackground}>
              <View style={[styles.gaugeTick, { height: 12 }]} />
              <View style={[styles.gaugeTick, { height: 16 }]} />
              <View style={[styles.gaugeTick, { height: 10 }]} />
              <View style={[styles.gaugeTick, { height: 22 }]} />
              <View style={[styles.gaugeTick, { height: 14 }]} />
              {/* Highlight Pin mapped dynamically across 4% - 96% */}
              <View
                style={[
                  styles.centerIndicatorPin,
                  { left: `${Math.max(4, Math.min(96, displaySoilPct))}%` },
                ]}
              >
                <View
                  style={[
                    styles.pinHead,
                    { backgroundColor: isDrySoil ? '#C0392B' : '#23865A' },
                  ]}
                />
                <View
                  style={[
                    styles.pinLine,
                    { backgroundColor: isDrySoil ? '#C0392B' : '#23865A' },
                  ]}
                />
              </View>
              <View style={[styles.gaugeTick, { height: 18 }]} />
              <View style={[styles.gaugeTick, { height: 12 }]} />
              <View style={[styles.gaugeTick, { height: 16 }]} />
              <View style={[styles.gaugeTick, { height: 14 }]} />
            </View>
          </View>

          {/* Live Sensor vs Satellite Proxy Badge */}
          <View style={styles.soilFooterRow}>
            <View
              style={[
                styles.satelliteBadge,
                soilReading && isSoilLive && { backgroundColor: '#E0F2E9' },
              ]}
            >
              <Text
                style={[
                  styles.satelliteText,
                  soilReading && isSoilLive && { color: '#123D2C', fontWeight: '700' },
                ]}
              >
                {soilReading
                  ? `${isSoilLive ? '🟢 LIVE' : '🟡 LAST'} ${soilReading.deviceId} • ${formatSensorAge(
                    soilReading.recordedAt,
                    isOdia
                  )} (ADC ${soilReading.rawAdc})`
                  : `🛰️ Calibrated via Sentinel-2 (NDVI: ${satellite?.ndvi || '0.68'})`}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.soilRefreshChip}
              onPress={() => void refreshSoil()}
              activeOpacity={0.75}
            >
              <Text style={styles.soilRefreshText}>↻</Text>
            </TouchableOpacity>
          </View>

          {isDrySoil && soilReading ? (
            <TouchableOpacity
              style={styles.dryAlertBar}
              onPress={() => {
                setNotes(
                  `Live soil probe alert (${soilReading.deviceId}): ${soilReading.moisturePercent}% moisture`
                );
                setUrgency('urgent');
                setModalVisible(true);
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.dryAlertText}>
                ⚠️{' '}
                {isOdia
                  ? `ମାଟି ଶୁଖିଲା (${soilReading.moisturePercent}%) — ଜଳ ଆବେଦନ କରନ୍ତୁ →`
                  : `Dry Soil Detected (${soilReading.moisturePercent}%) — Request Water →`}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* CARD 4: INTERACTIVE SCROLLABLE CALENDAR & AGRICULTURAL ACTIVITIES */}
        <View style={styles.whiteCard}>
          <View style={styles.cardHeader}>
            <View style={styles.indicatorTitleRow}>
              <Text style={{ fontSize: 16, marginRight: 6 }}>📅</Text>
              <Text style={styles.cardHeaderLabel}>
                {isOdia ? 'ଜଳସେଚନ ଓ କୃଷି କ୍ୟାଲେଣ୍ଡର' : 'Irrigation & Crop Calendar'}
              </Text>
            </View>
            <Text style={styles.calendarMonthLabel}>
              {selectedDay.monthName} {selectedDay.date.getFullYear()}
            </Text>
          </View>

          {/* Horizontal Scrollable Date Strip */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.calendarStrip}
          >
            {daysList.map((item, idx) => {
              const isSelected = idx === selectedDayIndex;
              return (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.dayChip,
                    isSelected && styles.dayChipSelected,
                    item.isToday && !isSelected && styles.dayChipToday,
                  ]}
                  onPress={() => setSelectedDayIndex(idx)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.dayChipName,
                      isSelected && styles.dayChipTextSelected,
                    ]}
                  >
                    {item.dayName}
                  </Text>
                  <Text
                    style={[
                      styles.dayChipNum,
                      isSelected && styles.dayChipTextSelected,
                    ]}
                  >
                    {item.dayNum}
                  </Text>
                  {/* Indicator Dot */}
                  <View
                    style={[
                      styles.dayDot,
                      item.hasIrrigation && styles.dayDotGreen,
                      item.hasRain && styles.dayDotBlue,
                      isSelected && { backgroundColor: '#FFFFFF' },
                    ]}
                  />
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* DYNAMIC ACTIVITY DRAWER FOR SELECTED DATE */}
          <View style={styles.activityDrawer}>
            <View style={styles.drawerHeaderRow}>
              <Text style={styles.drawerDateTitle}>
                {selectedDay.dayName}, {selectedDay.dayNum} {selectedDay.monthName}
              </Text>
              <View
                style={[
                  styles.statusTag,
                  selectedDay.hasIrrigation
                    ? styles.statusTagGreen
                    : selectedDay.hasRain
                      ? styles.statusTagBlue
                      : styles.statusTagGray,
                ]}
              >
                <Text
                  style={[
                    styles.statusTagText,
                    selectedDay.hasIrrigation
                      ? styles.statusTagTextGreen
                      : selectedDay.hasRain
                        ? styles.statusTagTextBlue
                        : styles.statusTagTextGray,
                  ]}
                >
                  {selectedDay.hasIrrigation
                    ? (isOdia ? 'ଜଳସେଚନ ଯୋଜନା' : 'Irrigation Day')
                    : selectedDay.hasRain
                      ? (isOdia ? 'ବର୍ଷା ସତର୍କତା' : 'Rain Forecast')
                      : (isOdia ? 'କେନାଲ ବିଶ୍ରାମ' : 'Canal Rest')}
                </Text>
              </View>
            </View>

            {/* PUMP / CANAL OPERATIONAL WINDOW */}
            <View style={styles.activityDetailBox}>
              <Text style={styles.activityBoxTitle}>
                ⏱️ {isOdia ? 'ପମ୍ପ କାର୍ଯ୍ୟକ୍ଷମ ସମୟ' : 'Pump Operational Window'}
              </Text>
              <Text style={styles.activityBoxDesc}>{selectedDay.pumpWindow}</Text>
            </View>

            {/* CROP WATER NEED */}
            <View style={styles.activityDetailBox}>
              <Text style={styles.activityBoxTitle}>
                💧 {isOdia ? 'ଫସଲ ଜଳ ଆବଶ୍ୟକତା' : 'Crop Water Requirement'}
              </Text>
              <Text style={styles.activityBoxDesc}>{selectedDay.waterNeed}</Text>
            </View>

            {/* IMD WEATHER ADVISORY */}
            <View style={styles.activityDetailBox}>
              <Text style={styles.activityBoxTitle}>
                ⛅ {isOdia ? 'ପାଣିପାଗ ସୂଚନା' : 'Weather Outlook'}
              </Text>
              <Text style={styles.activityBoxDesc}>{selectedDay.weatherOutlook}</Text>
            </View>

            {/* RECOMMENDED TASKS */}
            <Text style={styles.tasksHeader}>
              📋 {isOdia ? 'ନିର୍ଦ୍ଦିଷ୍ଟ କୃଷି କାର୍ଯ୍ୟସୂଚୀ' : 'Scheduled Field Tasks'}
            </Text>
            {selectedDay.tasks.map((task, tIdx) => (
              <View key={tIdx} style={styles.taskItemRow}>
                <Text style={styles.taskCheckIcon}>✓</Text>
                <Text style={styles.taskItemText}>{task}</Text>
              </View>
            ))}

            {/* COPILOT BUTTON FOR THIS DAY */}
            <TouchableOpacity
              style={styles.dayCopilotBtn}
              onPress={() => router.push('/copilot')}
              activeOpacity={0.8}
            >
              <Text style={styles.dayCopilotBtnText}>
                ✨ {isOdia ? 'ଏହି ଦିନ ପାଇଁ Copilot କୁ ପଚାରନ୍ତୁ' : 'Ask Copilot About This Day'} →
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* CARD 5: CROP STAGE & SCHEME STATUS */}
        <View style={styles.whiteCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardHeaderLabel}>
              {isOdia ? 'ବର୍ତ୍ତମାନର ଫସଲ ଅବସ୍ଥା' : 'Current Crop Stage'}
            </Text>
            <Text style={styles.schemeTag} numberOfLines={1}>
              {session?.farmerId || session?.associatedSchemeId || '-'}
            </Text>
          </View>

          <Text style={styles.cropTitle}>
            {crop?.cropName || '-'} • {crop?.season || '-'}
          </Text>
          <Text style={styles.cropStageSub}>
            {crop?.currentStageName || '-'} ({isOdia ? 'ଦିନ' : 'Day'} {crop?.currentStageDay || 1})
          </Text>

          <View style={styles.scheduleWindowBox}>
            <Text style={styles.scheduleWindowText}>
              ⏱️ {t.pumpOperationalWindow}
            </Text>
          </View>
        </View>

        {/* CARD 6: INTELLIGENT PUMP SCHEDULING & TOD MATRIX */}
        <View style={styles.whiteCard}>
          <View style={styles.cardHeader}>
            <View style={styles.indicatorTitleRow}>
              <View style={[styles.greenDot, { backgroundColor: '#23865A' }]} />
              <Text style={styles.cardHeaderLabel}>
                {isOdia ? 'ବୁଦ୍ଧିମାନ ପମ୍ପ କାର୍ଯ୍ୟସୂଚୀ (TOD)' : 'Intelligent Pump Scheduling'}
              </Text>
            </View>
            <View style={styles.solverPillBadge}>
              <Text style={styles.solverPillBadgeText}>TOD SOLVER</Text>
            </View>
          </View>

          <View style={styles.highlightWindowBox}>
            <Text style={styles.highlightWindowTitle}>
              ⏱️ {isOdia ? 'ଆଗାମୀ ନିର୍ଦ୍ଧାରିତ ପମ୍ପ ସମୟ:' : 'Next Optimized Pump Window:'}
            </Text>
            <Text style={styles.highlightWindowTime}>17:30 – 21:30 IST (4.0 hrs)</Text>
            <Text style={styles.highlightWindowSub}>
              {isOdia
                ? 'କେନାଲ ଗେଟ୍: ମାଇନର-୪ ତଳିଆ କ୍ଷେତ • VT-50HP ପମ୍ପ ୧ ଚାଲୁ'
                : 'Canal Gate: Minor-4 Tail Reach • VT-50HP Pump 1 Active'}
            </Text>
          </View>

          <View style={styles.statPillsRow}>
            <View style={[styles.statPill, { backgroundColor: '#E0F2E9' }]}>
              <Text style={[styles.statPillText, { color: '#123D2C', fontSize: 11 }]}>
                ⚡ Off-Peak ₹3.20/kWh
              </Text>
            </View>
            <View style={[styles.statPill, { backgroundColor: '#EEF4F8' }]}>
              <Text style={[styles.statPillText, { color: '#1D4F73', fontSize: 11 }]}>
                🌧️ Rain Pause &gt;10mm
              </Text>
            </View>
            <View style={[styles.statPill, { backgroundColor: '#EAF2E2' }]}>
              <Text style={[styles.statPillText, { color: '#23865A', fontSize: 11 }]}>
                💰 38% Saved
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.cardActionLink}
            onPress={() => router.push('/(tabs)/irrigation')}
            activeOpacity={0.8}
          >
            <Text style={styles.cardActionLinkText}>
              {isOdia ? 'ସମ୍ପୂର୍ଣ୍ଣ ପମ୍ପ କାର୍ଯ୍ୟସୂଚୀ ଓ ଅଡିଟ୍ ଦେଖନ୍ତୁ →' : 'View Full Pumping Schedule & Audit →'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* CARD 7: WATER & ENERGY AUDIT & PUMP FLEET HEALTH */}
        <View style={styles.whiteCard}>
          <View style={styles.cardHeader}>
            <View style={styles.indicatorTitleRow}>
              <Text style={{ fontSize: 16, marginRight: 6 }}>💧</Text>
              <Text style={styles.cardHeaderLabel}>
                {isOdia ? 'ଜଳ-ଶକ୍ତି ଅଡିଟ୍ ଓ ପମ୍ପ ସ୍ୱାସ୍ଥ୍ୟ' : 'Water-Energy Audit & Pump Fleet'}
              </Text>
            </View>
            <View style={styles.healthScoreBadge}>
              <Text style={styles.healthScoreText}>Score 88/100 (A)</Text>
            </View>
          </View>

          <View style={styles.auditMetricsRow}>
            <View style={styles.auditMetricBox}>
              <Text style={styles.auditMetricValue}>0.260</Text>
              <Text style={styles.auditMetricLabel}>kWh / 1,000 L</Text>
              <Text style={styles.auditMetricSub}>7.1% Better vs 0.280</Text>
            </View>

            <View style={styles.auditMetricBox}>
              <Text style={styles.auditMetricValue}>12.68%</Text>
              <Text style={styles.auditMetricLabel}>Conveyance Loss</Text>
              <Text style={styles.auditMetricSub}>Within 15% Norm</Text>
            </View>

            <View style={styles.auditMetricBox}>
              <Text style={[styles.auditMetricValue, { color: '#23865A' }]}>522 kg</Text>
              <Text style={styles.auditMetricLabel}>CO₂ Mitigated</Text>
              <Text style={styles.auditMetricSub}>CEA Grid Standard</Text>
            </View>
          </View>

          {/* Pump Fleet Health Snippet */}
          <View style={styles.pumpSnippetBox}>
            <Text style={styles.pumpSnippetTitle}>
              ⚙️ {isOdia ? `ପମ୍ପ ସ୍ୱାସ୍ଥ୍ୟ (${session?.schemeName || 'ଯୋଜନା'}):` : `Scheme Pumps (${session?.schemeName || 'Assigned Lift Scheme'}):`}
            </Text>
            <Text style={styles.pumpSnippetDesc}>
              🟢 Pump 1: 58.4A, 64°C (94%) • 🟡 Pump 2: Standby • 🔴 Pump 3: High Temp (64%)
            </Text>
          </View>

          <TouchableOpacity
            style={styles.cardActionLink}
            onPress={() => router.push('/(tabs)/irrigation')}
            activeOpacity={0.8}
          >
            <Text style={styles.cardActionLinkText}>
              {isOdia ? 'ବିସ୍ତୃତ ପମ୍ପ ସ୍ୱାସ୍ଥ୍ୟ ଓ କ୍ଷତି ରିପୋର୍ଟ →' : 'Inspect Pump Telemetry & Losses →'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* AI COPILOT SHORTCUT */}
        <TouchableOpacity
          style={styles.copilotShortcutCard}
          onPress={() => router.push('/copilot')}
          activeOpacity={0.85}
        >
          <View style={styles.copilotIconBadge}>
            <Text style={{ fontSize: 20 }}>🤖</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.copilotTitle}>Ask SYNJAL Copilot</Text>
            <Text style={styles.copilotSub}>
              Bilingual farming guidance, crop water needs & weather advisories
            </Text>
          </View>
          <Text style={styles.copilotArrow}>→</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* IRRIGATION REQUEST MODAL */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Request Water Allocation</Text>
            <Text style={styles.modalSub}>
              Select irrigation duration for {crop?.cropName || 'your crops'}
            </Text>

            <Text style={styles.modalLabel}>Required Pumping Duration (Hours)</Text>
            <View style={styles.hoursRow}>
              {['2', '4', '6', '8'].map((hr) => (
                <TouchableOpacity
                  key={hr}
                  style={[
                    styles.hourChip,
                    requestedHours === hr && styles.hourChipActive,
                  ]}
                  onPress={() => setRequestedHours(hr)}
                >
                  <Text
                    style={[
                      styles.hourChipText,
                      requestedHours === hr && styles.hourChipTextActive,
                    ]}
                  >
                    {hr} hrs
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Urgency Priority</Text>
            <View style={styles.urgencyRow}>
              {(['routine', 'urgent', 'critical'] as const).map((lvl) => (
                <TouchableOpacity
                  key={lvl}
                  style={[
                    styles.urgencyChip,
                    urgency === lvl && styles.urgencyChipActive,
                  ]}
                  onPress={() => setUrgency(lvl)}
                >
                  <Text
                    style={[
                      styles.urgencyChipText,
                      urgency === lvl && styles.urgencyChipTextActive,
                    ]}
                  >
                    {lvl.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Field Notes (Optional)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Tail-end canal branch, top-soil drying"
              placeholderTextColor={COLORS.textMuted}
              value={notes}
              onChangeText={setNotes}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalSubmitBtn}
                onPress={handleApplyIrrigation}
              >
                <Text style={styles.modalSubmitText}>Submit Request</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ESP32 SOIL SENSOR PAIRING MODAL */}
      <Modal
        visible={sensorModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSensorModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {isOdia ? 'ମୃତ୍ତିକା ସେନ୍ସର ଯୋଡ଼ନ୍ତୁ' : 'Pair ESP32 Soil Sensor'}
            </Text>
            <Text style={styles.modalSub}>
              {isOdia
                ? 'ଆପଣଙ୍କ ESP32 ଡିଭାଇସ୍ ID ପ୍ରବେଶ କରନ୍ତୁ (ଯଥା: ESP32-SOIL-01)'
                : 'Enter the Device ID flashed on your ESP32 board (default: ESP32-SOIL-01)'}
            </Text>

            <Text style={styles.modalLabel}>Device ID</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="ESP32-SOIL-01"
              placeholderTextColor={COLORS.textMuted}
              value={deviceIdInput}
              onChangeText={setDeviceIdInput}
              autoCapitalize="characters"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setSensorModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalSubmitBtn}
                onPress={() => {
                  void updatePairedSoilDevice(deviceIdInput);
                  setSensorModalVisible(false);
                }}
              >
                <Text style={styles.modalSubmitText}>Save & Sync</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  ruleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#DCE8D5',
  },
  ruleHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ruleTagPill: {
    backgroundColor: '#EAF2E2',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  ruleTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },
  ruleStatusChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  ruleStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  ruleHeadline: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  ruleSummary: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
    marginBottom: 12,
  },
  ruleMetricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  ruleMetricBox: {
    flex: 1,
    backgroundColor: '#F8F6EF',
    borderRadius: 12,
    padding: 9,
  },
  ruleMetricLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  ruleMetricVal: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  ruleWarnText: {
    fontSize: 11,
    color: '#8A4A32',
    marginTop: 4,
  },
  ruleAdvisoryNote: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: 4,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background, // Exact warm cream canvas #F6F4EB
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 8,
  },
  brandIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.cardBg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.cardBg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginRight: 10,
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.badgePeachIcon,
  },
  avatarButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    overflow: 'hidden',
  },
  avatarCircle: {
    flex: 1,
    backgroundColor: '#FDEEE9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 110,
  },
  greetingSection: {
    marginTop: 14,
    marginBottom: 18,
  },
  greetingTitle: {
    fontSize: 30,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  greetingDate: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  whiteCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  indicatorTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginRight: 8,
  },
  cardHeaderLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  menuDots: {
    fontSize: 16,
    color: COLORS.textMuted,
    letterSpacing: 2,
  },
  // GPS Location Card Styles
  refreshGpsBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#F6F4EB',
  },
  refreshGpsText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  coordsBadge: {
    backgroundColor: '#F6F4EB',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginRight: 8,
  },
  coordsText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  accuracyBadge: {
    backgroundColor: '#EAF2E2',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  accuracyText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#23865A',
  },
  locationDetailTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  locationDetailSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 10,
  },
  canalStatusPill: {
    backgroundColor: '#F1F8F4',
    borderWidth: 1,
    borderColor: '#DCEFE3',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  canalStatusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#123D2C',
  },
  // Humidity Card Styles
  humidityDataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 20,
  },
  hugeStatNumber: {
    fontSize: 48,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -1,
  },
  miniHistogram: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 40,
    paddingBottom: 4,
  },
  bar: {
    width: 8,
    backgroundColor: '#EAE6D8',
    borderRadius: 4,
    marginLeft: 6,
  },
  barActive: {
    backgroundColor: COLORS.primary,
  },
  statPillsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statPill: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    alignItems: 'center',
    marginHorizontal: 3,
  },
  statPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  // Action Card Styles
  actionCard: {
    backgroundColor: COLORS.primary, // Exact solid olive green from reference
    borderRadius: 24,
    padding: 22,
    marginBottom: 16,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  actionCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  actionCardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  actionMenuDots: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    letterSpacing: 2,
  },
  actionCardSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 18,
  },
  ticketQuickRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  ticketQuickCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: '#E8E3D5',
    gap: 9,
  },
  ticketQuickIcon: {
    fontSize: 20,
  },
  ticketQuickTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  ticketQuickSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  // Soil Moisture Gauge Styles
  gaugeScaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  scaleLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  scaleLabelActive: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: -8,
  },
  gaugeGraphicContainer: {
    height: 44,
    justifyContent: 'center',
    marginBottom: 14,
  },
  gaugeBarBackground: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 30,
    paddingHorizontal: 10,
    position: 'relative',
  },
  gaugeTick: {
    width: 2,
    backgroundColor: '#EAE6D8',
    borderRadius: 1,
  },
  centerIndicatorPin: {
    position: 'absolute',
    left: '50%',
    bottom: -6,
    alignItems: 'center',
    transform: [{ translateX: -1 }],
  },
  pinHead: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.textPrimary,
  },
  pinLine: {
    width: 2,
    height: 38,
    backgroundColor: COLORS.textPrimary,
  },
  satelliteBadge: {
    backgroundColor: '#F6F4EB',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  satelliteText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  soilFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  soilRefreshChip: {
    width: 32,
    height: 32,
    borderRadius: 12,
    backgroundColor: '#F6F4EB',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soilRefreshText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  dryAlertBar: {
    marginTop: 10,
    backgroundColor: '#FDEEE9',
    borderWidth: 1,
    borderColor: '#F5C6BE',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  dryAlertText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#C0392B',
  },
  // Calendar Strip & Activity Drawer Styles
  calendarMonthLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  calendarStrip: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 16,
  },
  dayChip: {
    width: 54,
    height: 72,
    borderRadius: 18,
    backgroundColor: '#F6F4EB',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    paddingVertical: 6,
  },
  dayChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  dayChipToday: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  dayChipName: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  dayChipNum: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  dayChipTextSelected: {
    color: '#FFFFFF',
  },
  dayDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'transparent',
  },
  dayDotGreen: {
    backgroundColor: '#23865A',
  },
  dayDotBlue: {
    backgroundColor: '#3979A8',
  },
  activityDrawer: {
    backgroundColor: '#FAF9F5',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#ECE8DC',
  },
  drawerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  drawerDateTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statusTag: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  statusTagGreen: {
    backgroundColor: '#DCEFE3',
  },
  statusTagBlue: {
    backgroundColor: '#E0EEF8',
  },
  statusTagGray: {
    backgroundColor: '#EAE6D8',
  },
  statusTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusTagTextGreen: {
    color: '#123D2C',
  },
  statusTagTextBlue: {
    color: '#1D4F73',
  },
  statusTagTextGray: {
    color: '#5C6B61',
  },
  activityDetailBox: {
    marginBottom: 10,
  },
  activityBoxTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  activityBoxDesc: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  tasksHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 6,
    marginBottom: 8,
  },
  taskItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  taskCheckIcon: {
    fontSize: 12,
    color: '#23865A',
    fontWeight: '800',
    marginRight: 8,
  },
  taskItemText: {
    fontSize: 12,
    color: COLORS.textPrimary,
    flex: 1,
  },
  dayCopilotBtn: {
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCEFE3',
    alignItems: 'center',
  },
  dayCopilotBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  // Scheme and Crop Styles
  cropTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  cropStageSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  schemeTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4E6539',
    backgroundColor: '#EAF2E2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  scheduleWindowBox: {
    backgroundColor: '#F6F4EB',
    borderRadius: 14,
    padding: 12,
  },
  scheduleWindowText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  copilotShortcutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 16,
  },
  copilotIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F3EDF7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  copilotTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  copilotSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  copilotArrow: {
    fontSize: 18,
    color: COLORS.textSecondary,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.cardBg,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  modalSub: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 20,
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  hoursRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  hourChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: '#F6F4EB',
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  hourChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  hourChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  hourChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  urgencyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  urgencyChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#F6F4EB',
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  urgencyChipActive: {
    backgroundColor: '#1E231C',
    borderColor: '#1E231C',
  },
  urgencyChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  urgencyChipTextActive: {
    color: '#FFFFFF',
  },
  modalInput: {
    backgroundColor: '#F6F4EB',
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: 'row',
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 24,
    backgroundColor: '#F6F4EB',
    alignItems: 'center',
    marginRight: 8,
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modalSubmitBtn: {
    flex: 2,
    paddingVertical: 16,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    marginLeft: 8,
  },
  modalSubmitText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // Added Styles for Intelligent Scheduling & Water-Energy Audit Cards
  solverPillBadge: {
    backgroundColor: '#EAF2E2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  solverPillBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#23865A',
  },
  highlightWindowBox: {
    backgroundColor: '#F6F4EB',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  highlightWindowTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  highlightWindowTime: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 3,
  },
  highlightWindowSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cardActionLink: {
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F8F6F0',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EAE6DC',
  },
  cardActionLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  healthScoreBadge: {
    backgroundColor: '#DCEFE3',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  healthScoreText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#123D2C',
  },
  auditMetricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  auditMetricBox: {
    flex: 1,
    backgroundColor: '#F6F4EB',
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
  },
  auditMetricValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  auditMetricLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  auditMetricSub: {
    fontSize: 9,
    color: '#23865A',
    fontWeight: '600',
    marginTop: 3,
    textAlign: 'center',
  },
  pumpSnippetBox: {
    backgroundColor: '#FAFAF8',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ECE8DC',
  },
  pumpSnippetTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  pumpSnippetDesc: {
    fontSize: 11,
    color: COLORS.textPrimary,
    marginTop: 3,
    lineHeight: 16,
  },
  // 1x1 Tile Grid Styles
  oneByOneRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  oneByOneTile: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: COLORS.cardBg,
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  tileTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tileLiveTag: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tileLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  tileLiveLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 0.3,
  },
  tileDeltaPill: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  tileDeltaText: {
    fontSize: 10,
    fontWeight: '800',
  },
  tileBigPrice: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  tileUnitSuffix: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  tileSparklineBox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  tileBottomMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#F2EFE6',
  },
  tileHiLo: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tileBillText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },
  tileCropTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  tileCropStage: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  tileDepthBox: {
    backgroundColor: '#F6F4EB',
    borderRadius: 12,
    paddingVertical: 7,
    paddingHorizontal: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tileDepthLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  tileDepthVal: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
});

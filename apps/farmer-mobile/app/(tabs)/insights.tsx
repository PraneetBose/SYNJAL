import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFarmerData } from '../../src/services/storage';
import { COLORS } from '../../src/theme/colors';

export default function InsightsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    weather,
    liveWeather,
    ruleRecommendation,
    recommendationExplanation,
    satelliteObs,
    farm,
    session,
    language,
    t,
  } = useFarmerData();
  const isOdia = language === 'or';

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 24) + 6 }]}>
      {/* Top Bar matching Phenomenon Studio style */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.pageTitle}>{t.weatherInsightsTitle}</Text>
          <Text style={styles.pageSubtitle}>{t.weatherSubtitle}</Text>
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
        {/* Today's Live Plot Weather Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>
              {isOdia ? 'ଆଜିର ପାଣିପାଗ ଓ ET0' : "Today's Plot Weather"}
            </Text>
            <Text style={styles.locationTag}>
              {liveWeather.status === 'live'
                ? 'OPEN-METEO LIVE'
                : liveWeather.status === 'loading'
                ? 'SYNCING...'
                : 'OFFLINE'}
            </Text>
          </View>
          <Text style={styles.cardSubtitle}>
            {liveWeather.status === 'live'
              ? `${session?.district || 'Odisha'} • ET0: ${
                  liveWeather.todayEt0MmPerDay ?? '--'
                } mm/day`
              : liveWeather.error || 'Weather sync unavailable offline.'}
          </Text>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1, backgroundColor: '#F8F6EF', borderRadius: 12, padding: 10 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: COLORS.textSecondary }}>
                {isOdia ? 'ଆର୍ଦ୍ରତା' : 'HUMIDITY'}
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 }}>
                {weather.forecast[0]?.humidityPercent ?? '--'}%
              </Text>
            </View>
            <View style={{ flex: 1, backgroundColor: '#FDEEE9', borderRadius: 12, padding: 10 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: COLORS.textSecondary }}>
                {isOdia ? 'ତାପମାତ୍ରା' : 'TEMP'}
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#8A4A32', marginTop: 2 }}>
                {weather.forecast[0]?.maxTempC ?? '--'}°C
              </Text>
            </View>
            <View style={{ flex: 1, backgroundColor: '#EEF4F8', borderRadius: 12, padding: 10 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: COLORS.textSecondary }}>
                {isOdia ? 'ବର୍ଷା' : '24H RAIN'}
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#1D4F73', marginTop: 2 }}>
                {liveWeather.status === 'live' ? `${liveWeather.forecastRainfall24hMm ?? 0} mm` : '--'}
              </Text>
            </View>
            <View style={{ flex: 1, backgroundColor: '#EAF2E2', borderRadius: 12, padding: 10 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: COLORS.textSecondary }}>
                {isOdia ? 'ପବନ' : 'WIND'}
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#23865A', marginTop: 2 }}>
                {weather.forecast[0]?.windSpeedKmh ?? '--'} km/h
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.cycloneCard}>
          <View style={styles.cycloneHeaderRow}>
            <View style={styles.cycloneBadge}>
              <Text style={{ fontSize: 16 }}>⚠️</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.cycloneTitle}>{t.cycloneAlert}</Text>
              <Text style={styles.cycloneText}>
                {language === 'or'
                  ? 'ବଙ୍ଗୋପସାଗରରେ ଲଘୁଚାପ ସୃଷ୍ଟି। କ୍ଷେତ୍ରର ନିଷ୍କାସନ ନାଳି ସଫା ରଖିବାକୁ ପରାମର୍ଶ। ଉଠା ଜଳସେଚନ ପମ୍ପିଂ କାର୍ଯ୍ୟସୂଚୀ ଅନୁଯାୟୀ ଚାଲୁ ରହିବ।'
                  : 'Low pressure developing over the Bay of Bengal. Farmers are advised to clear field drainage bunds. Scheduled lift pumping operates normally.'}
              </Text>
            </View>
          </View>
        </View>

        {/* 7-Day Basin Forecast Section */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>{t.sevenDayForecast}</Text>
            <Text style={styles.locationTag}>{farm?.village || 'Basin'}</Text>
          </View>
          <Text style={styles.cardSubtitle}>
            {language === 'or'
              ? 'IMD ଏବଂ ECMWF ମଲ୍ଟି-ମଡେଲ୍ ସମନ୍ୱୟ'
              : 'IMD & ECMWF Multi-Model Ensemble Adapter'}
          </Text>

          <View style={styles.forecastList}>
            {weather.forecast.map((d) => {
              const dateObj = new Date(d.date);
              const dayStr = dateObj.toLocaleDateString(language === 'or' ? 'or-IN' : 'en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              });

              const isRain = d.rainfallMm > 5 || d.precipitationProbability > 40;

              return (
                <View key={d.date} style={styles.forecastRow}>
                  <View style={[styles.weatherIconCircle, { backgroundColor: isRain ? COLORS.badgeBlue : COLORS.badgePeach }]}>
                    <Text style={{ fontSize: 16 }}>{isRain ? '🌧️' : '☀️'}</Text>
                  </View>

                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.forecastDate}>{dayStr}</Text>
                    <Text style={styles.conditionText}>{d.weatherCondition}</Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.tempRange}>
                      {d.maxTempC}° / {d.minTempC}°
                    </Text>
                    <Text style={[styles.rainAmount, isRain && styles.rainAmountActive]}>
                      {d.rainfallMm} mm ({d.precipitationProbability}%)
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Sentinel-2 Satellite Agro-Condition */}
        {satelliteObs && (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>{t.satelliteTitle}</Text>
              <View style={styles.satBadge}>
                <Text style={styles.satBadgeText}>10m L2A</Text>
              </View>
            </View>
            <Text style={styles.cardSubtitle}>
              {language === 'or' ? 'ଶେଷ ଉପଗ୍ରହ ଅତିକ୍ରମଣ:' : 'Last Pass:'}{' '}
              {new Date(satelliteObs.observationDate).toLocaleDateString()}
            </Text>

            <View style={styles.satGrid}>
              <View style={styles.satBox}>
                <Text style={styles.satName}>NDVI</Text>
                <Text style={styles.satVal}>{satelliteObs.ndvi}</Text>
                <Text style={styles.satLabel}>{t.canopyVigor}</Text>
              </View>
              <View style={styles.satBox}>
                <Text style={styles.satName}>NDWI</Text>
                <Text style={styles.satVal}>{satelliteObs.ndwi}</Text>
                <Text style={styles.satLabel}>{t.waterIndex}</Text>
              </View>
              <View style={styles.satBox}>
                <Text style={styles.satName}>EVI</Text>
                <Text style={styles.satVal}>{satelliteObs.evi}</Text>
                <Text style={styles.satLabel}>{t.vegetation}</Text>
              </View>
            </View>

            <View style={styles.advisoryCard}>
              <Text style={styles.advisoryHeading}>
                🛰️ {language === 'or' ? 'ଉପଗ୍ରହ ପରାମର୍ଶ:' : 'Satellite Observation:'}
              </Text>
              <Text style={styles.advisoryBody}>{satelliteObs.notes}</Text>
              <Text style={styles.confidenceText}>
                {t.confidenceScore}: {(satelliteObs.confidenceScore * 100).toFixed(0)}%
              </Text>
            </View>

            <Text style={styles.disclaimer}>{t.satelliteNotice}</Text>
          </View>
        )}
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
    fontSize: 22,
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
  cycloneCard: {
    backgroundColor: '#FFF8EE',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: '#F6E4C8',
  },
  cycloneHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cycloneBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FDEEE9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cycloneTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#8A4A32',
  },
  cycloneText: {
    fontSize: 12,
    color: '#6E4530',
    marginTop: 4,
    lineHeight: 18,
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
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontFamily: 'serif',
  },
  locationTag: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
    backgroundColor: COLORS.mint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  cardSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 16,
  },
  forecastList: {
    gap: 10,
  },
  forecastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9F8F3',
    padding: 12,
    borderRadius: 18,
  },
  weatherIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forecastDate: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  conditionText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  tempRange: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  rainAmount: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  rainAmountActive: {
    color: '#285D88',
    fontWeight: '600',
  },
  satBadge: {
    backgroundColor: COLORS.mint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  satBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  satGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  satBox: {
    flex: 1,
    backgroundColor: '#F9F8F3',
    padding: 12,
    borderRadius: 18,
    alignItems: 'center',
  },
  satName: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  satVal: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
    marginVertical: 4,
    fontFamily: 'serif',
  },
  satLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  advisoryCard: {
    backgroundColor: '#F4F7F2',
    padding: 14,
    borderRadius: 16,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  advisoryHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  advisoryBody: {
    fontSize: 12,
    color: COLORS.textPrimary,
    lineHeight: 18,
    marginTop: 4,
  },
  confidenceText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 6,
    fontWeight: '600',
  },
  disclaimer: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 12,
    lineHeight: 14,
    fontStyle: 'italic',
  },
});

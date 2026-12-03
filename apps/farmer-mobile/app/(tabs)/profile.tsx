import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFarmerData } from '../../src/services/storage';
import { COLORS } from '../../src/theme/colors';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, language, setLanguage, logout, t } = useFarmerData();

  const handleLogout = () => {
    Alert.alert(
      language === 'or' ? 'ଲଗ୍ ଆଉଟ୍ ନିଶ୍ଚିତ କରନ୍ତୁ' : 'Confirm Sign Out',
      language === 'or'
        ? 'ଆପଣ ନିଶ୍ଚିତ ଭାବରେ ଆପ୍ ରୁ ବାହାରିବାକୁ ଚାହାଁନ୍ତି କି?'
        : 'Are you sure you want to sign out of JalSetu on this device?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: language === 'or' ? 'ଲଗ୍ ଆଉଟ୍' : 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/welcome');
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 24) + 6 }]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Title */}
        <Text style={styles.screenTitle}>{t.moreTitle}</Text>

        {/* Farmer ID Digital Pass */}
        <View style={styles.idPassCard}>
          <View style={styles.idHeaderRow}>
            <Text style={styles.idPassTitle}>SYNJAL Farmer Pass</Text>
            <View style={styles.activePill}>
              <Text style={styles.activePillText}>Verified</Text>
            </View>
          </View>

          <Text style={styles.idPassNumber}>{session?.farmerId || '-'}</Text>
          <Text style={styles.idPassName}>{session?.fullName || '-'}</Text>

          <View style={styles.idPassFooter}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={styles.idPassSubLabel}>Assigned Lift Scheme</Text>
              <Text style={styles.idPassSubVal} numberOfLines={1}>
                {session?.schemeName || '-'}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.idPassSubLabel}>Village</Text>
              <Text style={styles.idPassSubVal}>{session?.village || '-'}</Text>
            </View>
          </View>
        </View>

        {/* LANGUAGE SELECTION (Matches user mandate: Only English OR Odia) */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>{t.languageSectionTitle}</Text>
          <Text style={styles.cardHeaderDesc}>
            Choose your preferred display language for the entire application.
          </Text>

          <TouchableOpacity
            style={[
              styles.langOption,
              language === 'en' && styles.langOptionActive,
            ]}
            onPress={() => setLanguage('en')}
            activeOpacity={0.8}
          >
            <View style={styles.langLeft}>
              <View
                style={[
                  styles.radioCircle,
                  language === 'en' && styles.radioCircleActive,
                ]}
              >
                {language === 'en' && <View style={styles.radioInner} />}
              </View>
              <Text style={styles.langOptionText}>{t.englishOption}</Text>
            </View>
            {language === 'en' && <Text style={styles.checkIcon}>✓</Text>}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.langOption,
              language === 'or' && styles.langOptionActive,
            ]}
            onPress={() => setLanguage('or')}
            activeOpacity={0.8}
          >
            <View style={styles.langLeft}>
              <View
                style={[
                  styles.radioCircle,
                  language === 'or' && styles.radioCircleActive,
                ]}
              >
                {language === 'or' && <View style={styles.radioInner} />}
              </View>
              <Text style={styles.langOptionText}>{t.odiaOption}</Text>
            </View>
            {language === 'or' && <Text style={styles.checkIcon}>✓</Text>}
          </TouchableOpacity>
        </View>

        {/* ACCOUNT & CONTACT DETAILS */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>Beneficiary Records</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Registered Email:</Text>
            <Text style={styles.infoValue}>{session?.email || '-'}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Mobile Number:</Text>
            <Text style={styles.infoValue}>{session?.mobileNumber || '-'}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>District Office:</Text>
            <Text style={styles.infoValue}>
              {session?.district ? `${session.district}, Odisha` : 'Odisha'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Block / Panchayat:</Text>
            <Text style={styles.infoValue}>
              {[session?.block, session?.gramPanchayat].filter(Boolean).join(', ') || '-'}
            </Text>
          </View>
        </View>

        {/* SIGN OUT BUTTON */}
        <TouchableOpacity
          style={styles.signOutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Text style={styles.signOutText}>{t.signOutBtn}</Text>
        </TouchableOpacity>

        {/* Version Footer */}
        <Text style={styles.versionText}>{t.versionInfo}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background, // Warm cream canvas
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 155,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '700',
    fontFamily: 'serif',
    color: COLORS.textPrimary,
    marginBottom: 20,
  },
  idPassCard: {
    backgroundColor: '#698154', // Solid olive green
    borderRadius: 24,
    padding: 22,
    marginBottom: 20,
    shadowColor: '#698154',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  idHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  idPassTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.8)',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  activePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activePillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  idPassNumber: {
    fontSize: 26,
    fontWeight: '800',
    fontFamily: 'monospace',
    color: '#FFFFFF',
    letterSpacing: 2,
    marginBottom: 4,
  },
  idPassName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 20,
  },
  idPassFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
    paddingTop: 12,
  },
  idPassSubLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.75)',
  },
  idPassSubVal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 2,
  },
  card: {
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
    elevation: 1,
  },
  cardHeaderTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  cardHeaderDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 16,
    lineHeight: 18,
  },
  langOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F6F4EB',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  langOptionActive: {
    backgroundColor: '#EAF2E2',
    borderColor: '#698154',
  },
  langLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.textMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  radioCircleActive: {
    borderColor: '#698154',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#698154',
  },
  langOptionText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  checkIcon: {
    fontSize: 16,
    fontWeight: '700',
    color: '#5D7744',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F6F4EB',
  },
  infoLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  signOutButton: {
    backgroundColor: '#FDEEE9',
    borderRadius: 24,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F8D5CB',
    marginTop: 8,
    marginBottom: 16,
  },
  signOutText: {
    color: '#D9534F',
    fontSize: 15,
    fontWeight: '700',
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 8,
  },
});

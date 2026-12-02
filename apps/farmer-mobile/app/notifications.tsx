import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFarmerData } from '../src/services/storage';
import { COLORS } from '../src/theme/colors';

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { notifications, markNotificationRead, language, t } = useFarmerData();

  const isOdia = language === 'or';

  const getVisuals = (type: string) => {
    switch (type) {
      case 'success':
        return { icon: '✓', badgeBg: COLORS.badgeGreen, badgeColor: COLORS.badgeGreenIcon };
      case 'warning':
      case 'alert':
        return { icon: '⚠️', badgeBg: COLORS.badgePeach, badgeColor: COLORS.badgePeachIcon };
      default:
        return { icon: '💧', badgeBg: COLORS.badgeBlue, badgeColor: COLORS.badgeBlueIcon };
    }
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 24) + 6 }]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* TOP BAR */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>

        <Text style={styles.screenTitle}>{t.notificationsTitle}</Text>

        <View style={styles.rightIcons}>
          <TouchableOpacity
            style={styles.iconCircle}
            onPress={() => router.push('/(tabs)/profile')}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: 16 }}>⚙️</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionHeader}>
          {isOdia ? 'ଆପଣଙ୍କର ସୂଚନା' : 'Your Account Alerts & Updates'}
        </Text>

        {notifications.length === 0 ? (
          <View style={styles.notifCard}>
            <View style={styles.notifContent}>
              <Text style={styles.notifTitle}>
                {isOdia ? 'କୌଣସି ନୂଆ ସୂଚନା ନାହିଁ' : 'All caught up'}
              </Text>
              <Text style={styles.notifDesc}>
                {isOdia
                  ? 'ଜଳସେଚନ ଆବେଦନ, ପମ୍ପ ସମୟ ଏବଂ ପାଣିପାଗ ସୂଚନା ଏଠାରେ ଦେଖାଯିବ।'
                  : 'Your irrigation approvals, pump schedules, and alerts will appear here.'}
              </Text>
            </View>
          </View>
        ) : (
          notifications.map((item) => {
            const visuals = getVisuals(item.type);
            const displayTitle = isOdia ? item.odiaTitle || item.title : item.title;
            const displayDesc = isOdia ? item.odiaMessage || item.message : item.message;
            const timeLabel = item.createdAt
              ? new Date(item.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';

            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.notifCard, !item.read && { borderColor: COLORS.primary }]}
                onPress={() => markNotificationRead(item.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.iconBadge, { backgroundColor: visuals.badgeBg }]}>
                  <Text style={{ fontSize: 16, color: visuals.badgeColor, fontWeight: '700' }}>
                    {visuals.icon}
                  </Text>
                </View>

                <View style={styles.notifContent}>
                  <View style={styles.notifHeaderRow}>
                    <Text style={styles.notifTitle}>{displayTitle}</Text>
                    <Text style={styles.notifTime}>{timeLabel}</Text>
                  </View>
                  <Text style={styles.notifDesc}>{displayDesc}</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.cardBg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  backIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  rightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.cardBg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 12,
    marginLeft: 4,
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  notifContent: {
    flex: 1,
  },
  notifHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  notifTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  notifTime: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  notifDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
});

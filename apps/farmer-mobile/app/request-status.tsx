import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFarmerData } from '../src/services/storage';
import { TicketStatusCard } from '../src/components/TicketStatusCard';
import { COLORS } from '../src/theme/colors';

type FilterType = 'all' | 'water' | 'electricity' | 'escalated';

export default function RequestStatusScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, requests, refreshRequestsFromCloud, language } = useFarmerData();

  const isOdia = language === 'or';
  const [filter, setFilter] = useState<FilterType>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');

  const handleSync = useCallback(async () => {
    setRefreshing(true);
    try {
      const ok = await refreshRequestsFromCloud();
      if (ok) {
        setLastSyncedAt(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        );
      }
    } finally {
      setRefreshing(false);
    }
  }, [refreshRequestsFromCloud]);

  useEffect(() => {
    void handleSync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredRequests = requests.filter((r) => {
    if (filter === 'water') return r.requestCategory !== 'electricity';
    if (filter === 'electricity') return r.requestCategory === 'electricity';
    if (filter === 'escalated') return (r.escalationLevel ?? 0) > 0;
    return true;
  });

  const openCount = requests.filter(
    (r) => r.status === 'submitted' || r.status === 'under_review'
  ).length;
  const approvedCount = requests.filter(
    (r) => r.status === 'approved' || r.status === 'scheduled' || r.status === 'fulfilled'
  ).length;
  const escalatedCount = requests.filter((r) => (r.escalationLevel ?? 0) > 0).length;

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 24) + 6 }]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.75}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.pageTitle}>
            {isOdia ? 'ଆବେଦନ ଓ ଟିକେଟ୍ ସ୍ଥିତି' : 'Requests & Ticket Status'}
          </Text>
          <Text style={styles.pageSub}>
            {session?.farmerId || 'SYNJAL'}
            {lastSyncedAt
              ? ` • ${isOdia ? 'ସିଙ୍କ୍:' : 'Synced'} ${lastSyncedAt}`
              : isOdia
              ? ' • ଲାଇଭ୍ ଅପଡେଟ୍'
              : ' • Pull down to refresh'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.syncPill}
          onPress={handleSync}
          activeOpacity={0.8}
        >
          <Text style={styles.syncPillText}>↻ {isOdia ? 'ସିଙ୍କ୍' : 'Sync'}</Text>
        </TouchableOpacity>
      </View>

      {/* Summary Strip */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryNum}>{openCount}</Text>
          <Text style={styles.summaryLabel}>{isOdia ? 'ବାକି ଅଛି' : 'Pending'}</Text>
        </View>
        <View style={[styles.summaryBox, { backgroundColor: '#EAF2E2' }]}>
          <Text style={[styles.summaryNum, { color: '#23865A' }]}>{approvedCount}</Text>
          <Text style={styles.summaryLabel}>{isOdia ? 'ଅନୁମୋଦିତ' : 'Approved'}</Text>
        </View>
        <View style={[styles.summaryBox, { backgroundColor: '#FFF3E0' }]}>
          <Text style={[styles.summaryNum, { color: '#B7791F' }]}>{escalatedCount}</Text>
          <Text style={styles.summaryLabel}>{isOdia ? 'ଉନ୍ନୀତ' : 'Escalated'}</Text>
        </View>
      </View>

      {/* Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        {(
          [
            { key: 'all', label: isOdia ? 'ସମସ୍ତ' : 'All' },
            { key: 'water', label: isOdia ? '💧 ଜଳ ଆବେଦନ' : '💧 Water' },
            { key: 'electricity', label: isOdia ? '⚡ ଟିକେଟ୍ / ବିଦ୍ୟୁତ' : '⚡ Tickets' },
            { key: 'escalated', label: isOdia ? '⚠️ ଉନ୍ନୀତ' : '⚠️ Escalated' },
          ] as { key: FilterType; label: string }[]
        ).map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.filterChip, filter === tab.key && styles.filterChipActive]}
            onPress={() => setFilter(tab.key)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.filterText,
                filter === tab.key && styles.filterTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleSync} />
        }
      >
        {filteredRequests.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              {isOdia ? 'କୌଣସି ଆବେଦନ ମିଳିଲା ନାହିଁ' : 'No matching requests or tickets'}
            </Text>
            <Text style={styles.emptyDesc}>
              {isOdia
                ? 'ଜଳ ଆବେଦନ କିମ୍ବା ବିଦ୍ୟୁତ/ସହାୟତା ଟିକେଟ୍ ଦାଖଲ କଲେ ତାହାର ଲାଇଭ୍ ସ୍ଥିତି ଏଠାରେ ଦେଖାଯିବ।'
                : 'Raise a water irrigation request or electricity/support ticket and track live official approvals, rejection reasons, and SLA escalations here.'}
            </Text>
            <TouchableOpacity
              style={styles.raiseBtn}
              onPress={() => router.push('/(tabs)/irrigation?mode=ticket')}
              activeOpacity={0.85}
            >
              <Text style={styles.raiseBtnText}>
                {isOdia ? '+ ନୂଆ ଆବେଦନ / ଟିକେଟ୍ କରନ୍ତୁ' : '+ Raise Water Request / Ticket'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredRequests.map((item) => (
            <TicketStatusCard
              key={item.id}
              item={item}
              isOdia={isOdia}
              showTimeline
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 18,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pageTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  pageSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  syncPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  syncPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  summaryBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  summaryNum: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  filterScroll: {
    maxHeight: 42,
    marginBottom: 10,
  },
  filterContent: {
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContent: {
    paddingBottom: 36,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 14,
  },
  raiseBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 22,
  },
  raiseBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

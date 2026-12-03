import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { IrrigationRequest } from '../shared/types';
import { COLORS } from '../theme/colors';

interface TicketStatusCardProps {
  item: IrrigationRequest;
  isOdia: boolean;
  showTimeline?: boolean;
}

export const TicketStatusCard: React.FC<TicketStatusCardProps> = ({
  item,
  isOdia,
  showTimeline = false,
}) => {
  const isTicket = item.requestCategory === 'electricity';
  const isApproved =
    item.status === 'approved' || item.status === 'scheduled' || item.status === 'fulfilled';
  const isRejected = item.status === 'rejected';
  const isPending = item.status === 'submitted' || item.status === 'under_review';
  const escalationLevel = item.escalationLevel ?? 0;

  const volume =
    item.officerReview?.allocatedVolumeLitres ||
    item.estimatedVolumeLitres ||
    Math.round(item.requestedHours * 138 * 3600);

  const dateLabel = item.submittedAt
    ? new Date(item.submittedAt).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const statusText = item.status.replace(/_/g, ' ').toUpperCase();

  return (
    <View style={styles.card}>
      {/* Top Row: Category + ID + Status */}
      <View style={styles.topRow}>
        <View style={styles.idWrap}>
          <View
            style={[
              styles.catBadge,
              { backgroundColor: isTicket ? '#FFF3E0' : '#EEF4F8' },
            ]}
          >
            <Text
              style={[
                styles.catText,
                { color: isTicket ? '#B7791F' : '#1D4F73' },
              ]}
            >
              {isTicket
                ? isOdia
                  ? '⚡ ଟିକେଟ୍'
                  : '⚡ TICKET'
                : isOdia
                ? '💧 ଜଳ'
                : '💧 WATER'}
            </Text>
          </View>
          <Text style={styles.reqId}>#{item.id.toUpperCase()}</Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            isApproved
              ? styles.statusBadgeApproved
              : isPending
              ? styles.statusBadgePending
              : styles.statusBadgeRejected,
          ]}
        >
          <Text
            style={[
              styles.statusBadgeText,
              isApproved
                ? styles.statusTextApproved
                : isPending
                ? styles.statusTextPending
                : styles.statusTextRejected,
            ]}
          >
            {statusText}
          </Text>
        </View>
      </View>

      {/* Escalation Banner if escalated past 5h or 48h SLA */}
      {escalationLevel > 0 ? (
        <View
          style={[
            styles.escalationBanner,
            { backgroundColor: escalationLevel >= 2 ? '#FDEEE9' : '#FFF7E6' },
          ]}
        >
          <Text
            style={[
              styles.escalationText,
              { color: escalationLevel >= 2 ? '#C0392B' : '#B7791F' },
            ]}
          >
            {escalationLevel >= 2 ? '🚨' : '⚠️'}{' '}
            {isOdia
              ? `ସ୍ତର ${escalationLevel} କୁ ଉନ୍ନୀତ (${(item.escalatedToRole || 'district_magistrate').replace('_', ' ')})`
              : `Escalated L${escalationLevel} → ${(item.escalatedToRole || 'District Magistrate').replace(/_/g, ' ')}`}
          </Text>
        </View>
      ) : null}

      {/* Title / Meta */}
      <Text style={styles.subjectLine}>
        {isTicket
          ? `${item.cropName} (${item.cropStage})`
          : `${item.cropName} • ${item.requestedHours} hrs (${volume.toLocaleString('en-IN')} L)`}
      </Text>

      <Text style={styles.metaText}>
        {isOdia ? 'ଜରୁରୀ:' : 'Urgency:'} {item.urgency.toUpperCase()}
        {dateLabel ? ` • ${dateLabel}` : ''}
      </Text>

      {/* Farmer Notes / Appeal Details */}
      {item.appealDetails || item.notes ? (
        <Text style={styles.notesText}>
          📝 {item.appealDetails || item.notes}
        </Text>
      ) : null}

      {/* Official Decision / Rejection Reason / No-Change Note */}
      {item.officerReview?.decisionReason ? (
        <View
          style={[
            styles.decisionBox,
            {
              backgroundColor: isRejected
                ? '#FDEEE9'
                : isApproved
                ? '#EAF2E2'
                : '#EEF2EE',
              borderColor: isRejected
                ? '#F5C6BE'
                : isApproved
                ? '#C8DFBE'
                : '#D8DED8',
            },
          ]}
        >
          <Text
            style={[
              styles.decisionTitle,
              { color: isRejected ? '#C0392B' : isApproved ? '#1F391D' : '#4C594B' },
            ]}
          >
            {isRejected
              ? isOdia
                ? `❌ ଅସ୍ୱୀକାର କାରଣ (${item.officerReview.officerName})`
                : `❌ Rejected by ${item.officerReview.officerName}`
              : isApproved
              ? isOdia
                ? `✓ ଅନୁମୋଦିତ (${item.officerReview.officerName})`
                : `✓ Approved by ${item.officerReview.officerName}`
              : isOdia
              ? `👁️ ସମୀକ୍ଷିତ (ସ୍ଥିତି ଅପରିବର୍ତ୍ତିତ)`
              : `👁️ Reviewed (Status Unchanged)`}
          </Text>
          <Text style={styles.decisionBody}>{item.officerReview.decisionReason}</Text>
          {item.officerReview.allocatedHours && isApproved ? (
            <Text style={styles.decisionAlloc}>
              ⏱️ {isOdia ? 'ଆବଣ୍ଟିତ ସମୟ:' : 'Allocated:'} {item.officerReview.allocatedHours} hrs
            </Text>
          ) : null}
        </View>
      ) : item.reviewNote ? (
        <View style={[styles.decisionBox, { backgroundColor: '#EEF2EE', borderColor: '#D8DED8' }]}>
          <Text style={[styles.decisionTitle, { color: '#4C594B' }]}>
            {isOdia ? '👁️ ଅଧିକାରୀଙ୍କ ଟିପ୍ପଣୀ' : '👁️ Officer Review Note'}
          </Text>
          <Text style={styles.decisionBody}>{item.reviewNote}</Text>
        </View>
      ) : null}

      {item.scheduledSlot ? (
        <View style={styles.slotBadge}>
          <Text style={styles.slotText}>
            ⏰ {isOdia ? 'ନିର୍ଦ୍ଧାରିତ ପମ୍ପିଂ:' : 'Scheduled:'}{' '}
            {new Date(item.scheduledSlot.startTime).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}{' '}
            -{' '}
            {new Date(item.scheduledSlot.endTime).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      ) : null}

      {/* Visual Step Timeline on Full Status Screen */}
      {showTimeline ? (
        <View style={styles.timelineRow}>
          <View style={styles.stepItem}>
            <View style={[styles.stepDot, styles.stepDotDone]} />
            <Text style={styles.stepLabel}>{isOdia ? 'ଦାଖଲ' : 'Submitted'}</Text>
          </View>
          <View style={[styles.stepLine, !isPending && styles.stepLineDone]} />
          <View style={styles.stepItem}>
            <View
              style={[
                styles.stepDot,
                escalationLevel > 0
                  ? styles.stepDotEscalated
                  : !isPending
                  ? styles.stepDotDone
                  : styles.stepDotActive,
              ]}
            />
            <Text style={styles.stepLabel}>
              {escalationLevel > 0
                ? isOdia
                  ? 'ଉନ୍ନୀତ'
                  : 'Escalated'
                : isOdia
                ? 'ସମୀକ୍ଷା'
                : 'Review'}
            </Text>
          </View>
          <View style={[styles.stepLine, (isApproved || isRejected) && styles.stepLineDone]} />
          <View style={styles.stepItem}>
            <View
              style={[
                styles.stepDot,
                isApproved
                  ? styles.stepDotDone
                  : isRejected
                  ? styles.stepDotRejected
                  : styles.stepDotIdle,
              ]}
            />
            <Text style={styles.stepLabel}>
              {isApproved
                ? isOdia
                  ? 'ଅନୁମୋଦିତ'
                  : 'Approved'
                : isRejected
                ? isOdia
                  ? 'ଅସ୍ୱୀକୃତ'
                  : 'Rejected'
                : isOdia
                ? 'ନିଷ୍ପତ୍ତି'
                : 'Decision'}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#F9F8F4',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#ECE7DC',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  idWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  catText: {
    fontSize: 10,
    fontWeight: '800',
  },
  reqId: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusBadgeApproved: { backgroundColor: '#DCEFE3' },
  statusBadgePending: { backgroundColor: '#FFF3E0' },
  statusBadgeRejected: { backgroundColor: '#FDEEE9' },
  statusBadgeText: { fontSize: 10, fontWeight: '800' },
  statusTextApproved: { color: '#123D2C' },
  statusTextPending: { color: '#B7791F' },
  statusTextRejected: { color: '#C0392B' },
  escalationBanner: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
  },
  escalationText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  subjectLine: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  notesText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 17,
  },
  decisionBox: {
    marginTop: 8,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
  },
  decisionTitle: {
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 3,
  },
  decisionBody: {
    fontSize: 12,
    color: COLORS.textPrimary,
    lineHeight: 17,
  },
  decisionAlloc: {
    fontSize: 11,
    fontWeight: '700',
    color: '#23865A',
    marginTop: 4,
  },
  slotBadge: {
    backgroundColor: '#EAF2E2',
    padding: 8,
    borderRadius: 10,
    marginTop: 8,
  },
  slotText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#123D2C',
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#EAE6D8',
  },
  stepItem: {
    alignItems: 'center',
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginBottom: 3,
  },
  stepDotDone: { backgroundColor: '#23865A' },
  stepDotActive: { backgroundColor: '#D97706' },
  stepDotEscalated: { backgroundColor: '#C0392B' },
  stepDotRejected: { backgroundColor: '#C0392B' },
  stepDotIdle: { backgroundColor: '#CBD5E1' },
  stepLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E2DDD0',
    marginHorizontal: 6,
    marginBottom: 14,
  },
  stepLineDone: {
    backgroundColor: '#23865A',
  },
});

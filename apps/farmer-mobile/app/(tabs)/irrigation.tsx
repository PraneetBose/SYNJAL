import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  RefreshControl,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFarmerData } from '../../src/services/storage';
import { TicketStatusCard } from '../../src/components/TicketStatusCard';
import { COLORS } from '../../src/theme/colors';

const TICKET_ISSUE_TYPES = [
  { key: 'Power Outage', labelEn: '⚡ Power Outage', labelOr: '⚡ ବିଦ୍ୟୁତ ବିଚ୍ଛିନ୍ନ' },
  { key: 'Low Voltage / Trip', labelEn: '🔌 Low Voltage', labelOr: '🔌 କମ୍ ଭୋଲ୍ଟେଜ୍' },
  { key: 'Tariff / Bill Appeal', labelEn: '🧾 Bill Appeal', labelOr: '🧾 ବିଲ୍ ଅଭିଯୋଗ' },
  { key: 'Feeder / Pump Fault', labelEn: '⚙️ Pump / Feeder', labelOr: '⚙️ ପମ୍ପ ତ୍ରୁଟି' },
] as const;

export default function IrrigationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const insets = useSafeAreaInsets();
  const {
    session,
    farm,
    crop,
    requests,
    ruleRecommendation,
    recommendationExplanation,
    submitIrrigationRequest,
    submitSupportTicket,
    refreshRequestsFromCloud,
    language,
    t,
  } = useFarmerData();

  const isOdia = language === 'or';
  const [activeSegment, setActiveSegment] = useState<'requests' | 'audit'>('requests');
  const [requestMode, setRequestMode] = useState<'water' | 'ticket'>('water');

  // Water Request Form State
  const [hours, setHours] = useState('3.0');
  const [urgency, setUrgency] = useState<'routine' | 'urgent' | 'critical'>('routine');
  const [notes, setNotes] = useState('');
  const [submittingWater, setSubmittingWater] = useState(false);
  const [successBanner, setSuccessBanner] = useState('');

  // Support / Electricity Ticket State
  const [ticketIssueType, setTicketIssueType] = useState<string>(TICKET_ISSUE_TYPES[0].key);
  const [ticketUrgency, setTicketUrgency] = useState<'routine' | 'urgent' | 'critical'>('urgent');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDetails, setTicketDetails] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (params.mode === 'ticket') {
      setActiveSegment('requests');
      setRequestMode('ticket');
    } else if (params.mode === 'water') {
      setActiveSegment('requests');
      setRequestMode('water');
    }
  }, [params.mode]);

  const handleSync = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshRequestsFromCloud();
    } finally {
      setRefreshing(false);
    }
  }, [refreshRequestsFromCloud]);

  useEffect(() => {
    void refreshRequestsFromCloud();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async () => {
    const numHours = parseFloat(hours);
    if (isNaN(numHours) || numHours <= 0 || numHours > 24) {
      Alert.alert(
        isOdia ? 'ଅବୈଧ ସମୟ' : 'Invalid Duration',
        isOdia
          ? 'ଦୟାକରି ୦.୫ ରୁ ୨୪ ଘଣ୍ଟା ମଧ୍ୟରେ ସମୟ ପ୍ରବେଶ କରନ୍ତୁ।'
          : 'Please enter watering duration between 0.5 and 24 hours.'
      );
      return;
    }

    setSubmittingWater(true);
    try {
      const { request, cloudSynced } = await submitIrrigationRequest(numHours, urgency, notes);
      if (!request) {
        Alert.alert(
          isOdia ? 'ଲଗିନ୍ ଆବଶ୍ୟକ' : 'Profile Not Ready',
          isOdia ? 'ଦୟାକରି ପ୍ରଥମେ ଲଗିନ୍ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ।' : 'Please log in with your farmer profile first.'
        );
        return;
      }
      setNotes('');
      setSuccessBanner(
        isOdia
          ? `ଆବେଦନ #${request.id.toUpperCase()} ଦାଖଲ ହେଲା`
          : `Request #${request.id.toUpperCase()} submitted${cloudSynced ? ' & synced to Official Portal' : ' (saved locally)'}`
      );
      setTimeout(() => setSuccessBanner(''), 5000);
    } finally {
      setSubmittingWater(false);
    }
  };

  const handleTicketSubmit = async () => {
    if (!ticketSubject.trim() && !ticketDetails.trim()) {
      Alert.alert(
        isOdia ? 'ବିବରଣୀ ଆବଶ୍ୟକ' : 'Details Required',
        isOdia
          ? 'ଦୟାକରି ସମସ୍ୟାର ଶୀର୍ଷକ କିମ୍ବା ବିବରଣୀ ଲେଖନ୍ତୁ।'
          : 'Please describe the electricity or support issue before raising a ticket.'
      );
      return;
    }

    setSubmittingTicket(true);
    try {
      const { request, cloudSynced, error } = await submitSupportTicket({
        issueType: ticketIssueType,
        urgency: ticketUrgency,
        subject: ticketSubject || ticketIssueType,
        details: ticketDetails,
      });

      if (!request) {
        Alert.alert(
          isOdia ? 'ଲଗିନ୍ ଆବଶ୍ୟକ' : 'Profile Not Ready',
          error || (isOdia ? 'ଦୟାକରି ପ୍ରଥମେ ଲଗିନ୍ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ।' : 'Please log in with your farmer profile first.')
        );
        return;
      }

      setTicketSubject('');
      setTicketDetails('');
      const msg = isOdia
        ? `ଟିକେଟ୍ #${request.id.toUpperCase()} ଦାଖଲ ହୋଇଛି (${cloudSynced ? 'ଅଫିସ୍ ପୋର୍ଟାଲ୍ ସହିତ ସିଙ୍କ୍' : 'ଅଫଲାଇନ୍ ସେଭ୍'})`
        : `Ticket #${request.id.toUpperCase()} raised${cloudSynced ? ' & synced to Official Portal' : ` (saved on device${error ? `: ${error}` : ''})`}`;
      setSuccessBanner(msg);
      Alert.alert(isOdia ? 'ଟିକେଟ୍ ଦାଖଲ ହେଲା' : 'Ticket Raised', msg);
      setTimeout(() => setSuccessBanner(''), 5000);
    } finally {
      setSubmittingTicket(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 24) + 6 }]}>
      {/* Top Bar matching Phenomenon Studio style */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.pageTitle}>
            {isOdia ? 'ଜଳସେଚନ ଓ ପମ୍ପ ଅଡିଟ୍' : 'Irrigation & Pump Audit'}
          </Text>
          <Text style={styles.pageSubtitle}>
            {isOdia
              ? 'ଉଠା ଜଳସେଚନ କାର୍ଯ୍ୟସୂଚୀ, ଜଳ-ଶକ୍ତି ଅଡିଟ୍ ଓ ପମ୍ପ ସ୍ୱାସ୍ଥ୍ୟ'
              : 'Lift pump scheduling, water-energy audit & fleet health'}
          </Text>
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

      {/* SEGMENTED SWITCH: REQUESTS vs AUDIT & PUMP INTELLIGENCE */}
      <View style={styles.segmentContainer}>
        <TouchableOpacity
          style={[
            styles.segmentBtn,
            activeSegment === 'requests' && styles.segmentBtnActive,
          ]}
          onPress={() => setActiveSegment('requests')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.segmentBtnText,
              activeSegment === 'requests' && styles.segmentBtnTextActive,
            ]}
          >
            💧 {isOdia ? 'ଜଳ ଆବେଦନ' : 'Water Requests'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.segmentBtn,
            activeSegment === 'audit' && styles.segmentBtnActive,
          ]}
          onPress={() => setActiveSegment('audit')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.segmentBtnText,
              activeSegment === 'audit' && styles.segmentBtnTextActive,
            ]}
          >
            ⚡ {isOdia ? 'ପମ୍ପ ଅଡିଟ୍ ଓ ସ୍ୱାସ୍ଥ୍ୟ' : 'Audit & Pump Health'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleSync} />
        }
      >
        {/* VIEW 1: SINGLE UNIFIED REQUEST WATER & RAISE TICKET TAB */}
        {activeSegment === 'requests' && (
          <>
            {successBanner ? (
              <View style={styles.successBox}>
                <Text style={styles.successText}>✓ {successBanner}</Text>
              </View>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {requestMode === 'water'
                  ? t.requestIrrigationTitle
                  : isOdia
                  ? 'ଟିକେଟ୍ / ବିଦ୍ୟୁତ ଅଭିଯୋଗ'
                  : 'Raise Support & Electricity Ticket'}
              </Text>
              <Text style={styles.cardDesc}>
                {requestMode === 'water'
                  ? t.requestSubtitle
                  : isOdia
                  ? 'ବିଦ୍ୟୁତ ସମସ୍ୟା, ଭୋଲ୍ଟେଜ୍ କିମ୍ବା ପମ୍ପ ଅଭିଯୋଗ ସିଧାସଳଖ ଅଧିକାରୀଙ୍କ ପୋର୍ଟାଲକୁ ପଠାନ୍ତୁ'
                  : 'Report feeder outages, voltage drops, billing appeals, or pump issues directly to authorities'}
              </Text>

              {/* Inline Type Selector inside the single card (no extra tab window) */}
              <Text style={styles.inputLabel}>
                {isOdia ? 'ଆବେଦନର ପ୍ରକାର' : 'Request Type'}
              </Text>
              <View style={styles.inlineTypeRow}>
                <TouchableOpacity
                  style={[
                    styles.inlineTypeChip,
                    requestMode === 'water' && styles.inlineTypeWaterActive,
                  ]}
                  onPress={() => setRequestMode('water')}
                  activeOpacity={0.85}
                >
                  <Text
                    style={[
                      styles.inlineTypeText,
                      requestMode === 'water' && styles.inlineTypeTextActive,
                    ]}
                  >
                    💧 {isOdia ? 'ଜଳସେଚନ ଆବେଦନ' : 'Water Supply'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.inlineTypeChip,
                    requestMode === 'ticket' && styles.inlineTypeTicketActive,
                  ]}
                  onPress={() => setRequestMode('ticket')}
                  activeOpacity={0.85}
                >
                  <Text
                    style={[
                      styles.inlineTypeText,
                      requestMode === 'ticket' && styles.inlineTypeTextActive,
                    ]}
                  >
                    🎫 {isOdia ? 'ଟିକେଟ୍ / ବିଦ୍ୟୁତ' : 'Raise Ticket'}
                  </Text>
                </TouchableOpacity>
              </View>

              {requestMode === 'water' ? (
                <>
                  {/* Pumping Duration (Hours) */}
                  <Text style={styles.inputLabel}>{t.wateringDuration}</Text>
                  <View style={styles.hoursRow}>
                    {['2.0', '3.0', '4.0', '6.0'].map((h) => (
                      <TouchableOpacity
                        key={h}
                        style={[styles.hourChip, hours === h && styles.hourChipActive]}
                        onPress={() => setHours(h)}
                      >
                        <Text
                          style={[
                            styles.hourChipText,
                            hours === h && styles.hourChipTextActive,
                          ]}
                        >
                          {h} hrs
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <TextInput
                    style={styles.input}
                    placeholder="Custom hours (e.g. 3.5)"
                    placeholderTextColor={COLORS.textMuted}
                    value={hours}
                    onChangeText={setHours}
                    keyboardType="decimal-pad"
                  />

                  {/* Estimated Volume Banner */}
                  <View style={styles.volumeBox}>
                    <Text style={styles.volumeLabel}>{t.estimatedVolume}</Text>
                    <Text style={styles.volumeValue}>
                      {(parseFloat(hours || '0') * 138 * 3600).toLocaleString('en-IN')}{' '}
                      {t.litres}
                    </Text>
                  </View>

                  {ruleRecommendation ? (
                    <View
                      style={{
                        backgroundColor: '#F3F7EE',
                        borderRadius: 14,
                        padding: 12,
                        marginTop: 10,
                        borderWidth: 1,
                        borderColor: '#DCE8D5',
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.primary }}>
                        📏 {isOdia ? 'ନିୟମ-ଆଧାରିତ ଆକଳନ' : 'Rule Engine Target'}:{' '}
                        {ruleRecommendation.decision.replace(/_/g, ' ')}
                      </Text>
                      <Text style={{ fontSize: 12, color: COLORS.textPrimary, marginTop: 4 }}>
                        {isOdia
                          ? recommendationExplanation?.or.headline
                          : recommendationExplanation?.en.headline}
                      </Text>
                      <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 4 }}>
                        {ruleRecommendation.estimatedWaterRequirementM3 !== null
                          ? `Target: ${ruleRecommendation.estimatedWaterRequirementM3} m³ (${(
                              ruleRecommendation.estimatedWaterRequirementLitres || 0
                            ).toLocaleString('en-IN')} L)`
                          : 'Target volume awaiting sensor/agronomic input'}
                        {ruleRecommendation.costEstimate
                          ? ` • ${ruleRecommendation.costEstimate.discom} Est. Power: ₹${ruleRecommendation.costEstimate.estimatedElectricityCostInr} (₹${ruleRecommendation.costEstimate.effectiveEnergyRateInrPerUnit}/u)`
                          : ''}
                      </Text>
                      <Text
                        style={{
                          fontSize: 10,
                          color: COLORS.textSecondary,
                          fontStyle: 'italic',
                          marginTop: 4,
                        }}
                      >
                        {isOdia
                          ? 'ପରାମର୍ଶ ମାତ୍ର — ଅଧିକାରୀଙ୍କ ଅନୁମୋଦନ ପରେ ପମ୍ପ ଚାଲିବ।'
                          : 'Advisory only — requires scheme authority approval.'}
                      </Text>
                    </View>
                  ) : null}

                  {/* Urgency Selector */}
                  <Text style={[styles.inputLabel, { marginTop: 14 }]}>{t.urgencyLevel}</Text>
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
                            styles.urgencyText,
                            urgency === lvl && styles.urgencyTextActive,
                          ]}
                        >
                          {lvl === 'routine'
                            ? t.routineUrgency
                            : lvl === 'urgent'
                            ? t.urgentUrgency
                            : t.criticalUrgency}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Field Observation Notes */}
                  <Text style={[styles.inputLabel, { marginTop: 14 }]}>{t.fieldNotes}</Text>
                  <TextInput
                    style={[styles.input, { height: 72, textAlignVertical: 'top' }]}
                    placeholder={
                      isOdia
                        ? 'ଯଥା: ତଳିଆ କ୍ଷେତରେ ମାଟି ଶୁଖିଲା ଅଛି'
                        : 'e.g. Soil moisture low in tail plot'
                    }
                    placeholderTextColor={COLORS.textMuted}
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                  />

                  <TouchableOpacity
                    style={styles.submitBtn}
                    onPress={handleSubmit}
                    disabled={submittingWater}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.submitBtnText}>
                      {submittingWater
                        ? isOdia
                          ? 'ପଠାଯାଉଛି...'
                          : 'Submitting...'
                        : `${t.submitRequestBtn} →`}
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Text style={styles.inputLabel}>
                    {isOdia ? 'ସମସ୍ୟାର ପ୍ରକାର' : 'Issue Category'}
                  </Text>
                  <View style={styles.issueGrid}>
                    {TICKET_ISSUE_TYPES.map((issue) => (
                      <TouchableOpacity
                        key={issue.key}
                        style={[
                          styles.issueChip,
                          ticketIssueType === issue.key && styles.issueChipActive,
                        ]}
                        onPress={() => setTicketIssueType(issue.key)}
                      >
                        <Text
                          style={[
                            styles.issueChipText,
                            ticketIssueType === issue.key && styles.issueChipTextActive,
                          ]}
                        >
                          {isOdia ? issue.labelOr : issue.labelEn}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.inputLabel}>{t.urgencyLevel}</Text>
                  <View style={styles.urgencyRow}>
                    {(['routine', 'urgent', 'critical'] as const).map((lvl) => (
                      <TouchableOpacity
                        key={lvl}
                        style={[
                          styles.urgencyChip,
                          ticketUrgency === lvl && styles.urgencyChipActive,
                        ]}
                        onPress={() => setTicketUrgency(lvl)}
                      >
                        <Text
                          style={[
                            styles.urgencyText,
                            ticketUrgency === lvl && styles.urgencyTextActive,
                          ]}
                        >
                          {lvl === 'routine'
                            ? t.routineUrgency
                            : lvl === 'urgent'
                            ? t.urgentUrgency
                            : t.criticalUrgency}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.inputLabel}>
                    {isOdia ? 'ଶୀର୍ଷକ' : 'Subject / Short Title'}
                  </Text>
                  <TextInput
                    style={styles.input}
                    placeholder={
                      isOdia
                        ? 'ଯଥା: ସକାଳ ୬ଟାରୁ ଫିଡର୍ ବିଦ୍ୟୁତ ନାହିଁ'
                        : 'e.g. Feeder tripped since 6 AM near Kalamati pump'
                    }
                    placeholderTextColor={COLORS.textMuted}
                    value={ticketSubject}
                    onChangeText={setTicketSubject}
                  />

                  <Text style={styles.inputLabel}>
                    {isOdia ? 'ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ' : 'Detailed Description'}
                  </Text>
                  <TextInput
                    style={[styles.input, { height: 84, textAlignVertical: 'top' }]}
                    placeholder={
                      isOdia
                        ? 'ମିଟର ନମ୍ବର, ବିଲ୍ ତ୍ରୁଟି କିମ୍ବା ପମ୍ପ ସମସ୍ୟା ଲେଖନ୍ତୁ...'
                        : 'Include meter/feeder details, bill unit discrepancy, or pump issue...'
                    }
                    placeholderTextColor={COLORS.textMuted}
                    value={ticketDetails}
                    onChangeText={setTicketDetails}
                    multiline
                  />

                  <TouchableOpacity
                    style={[styles.submitBtn, { backgroundColor: '#1E231C' }]}
                    onPress={handleTicketSubmit}
                    disabled={submittingTicket}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.submitBtnText}>
                      {submittingTicket
                        ? isOdia
                          ? 'ପଠାଯାଉଛି...'
                          : 'Submitting...'
                        : isOdia
                        ? 'ଟିକେଟ୍ ଦାଖଲ କରନ୍ତୁ →'
                        : 'Raise Ticket to Authority →'}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            {/* Live Request & Ticket Status Section */}
            <View style={styles.card}>
              <View style={styles.historyHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>
                    {isOdia ? 'ଆବେଦନ ଓ ଟିକେଟ୍ ସ୍ଥିତି' : 'Live Request & Ticket Status'}
                  </Text>
                  <Text style={styles.cardDesc}>
                    {isOdia
                      ? 'ଅଧିକାରୀଙ୍କ ନିଷ୍ପତ୍ତି, କାରଣ ଏବଂ ଉନ୍ନୀତ ସ୍ଥିତି ଦେଖନ୍ତୁ'
                      : 'Live decisions, rejection reasons & escalations'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.statusScreenBtn}
                  onPress={() => router.push('/request-status')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.statusScreenBtnText}>
                    {isOdia ? 'ସବୁ ଦେଖନ୍ତୁ →' : 'Full Status →'}
                  </Text>
                </TouchableOpacity>
              </View>

              {requests.length === 0 ? (
                <View style={styles.requestItem}>
                  <Text style={styles.reqMeta}>
                    {isOdia
                      ? 'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଆବେଦନ କିମ୍ବା ଟିକେଟ୍ ନାହିଁ। ଉପରେ ନୂଆ ଦାଖଲ କରନ୍ତୁ।'
                      : 'No water requests or tickets submitted yet. Use the form above to submit one.'}
                  </Text>
                </View>
              ) : (
                requests.map((r) => (
                  <TicketStatusCard key={r.id} item={r} isOdia={isOdia} />
                ))
              )}
            </View>
          </>
        )}

        {/* VIEW 2: AUDIT & PUMP INTELLIGENCE */}
        {activeSegment === 'audit' && (
          <>
            {/* SECTION 1: INTELLIGENT PUMP SCHEDULING (TOD SOLVER) */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={styles.cardTitle}>
                    ⚡ {isOdia ? 'ବୁଦ୍ଧିମାନ ପମ୍ପ କାର୍ଯ୍ୟସୂଚୀ (TOD)' : 'Intelligent Pump Scheduling'}
                  </Text>
                  <Text style={styles.cardDesc}>
                    {isOdia
                      ? 'Time-of-Day (TOD) ବିଦ୍ୟୁତ ଦର ଅନୁଯାୟୀ ସର୍ବୋତ୍ତମ ପମ୍ପିଂ'
                      : 'Mathematical solver with Time-of-Day tariff optimization'}
                  </Text>
                </View>
                <View style={styles.solverPill}>
                  <Text style={styles.solverPillText}>OPTIMAL</Text>
                </View>
              </View>

              {/* Current Operating Window */}
              <View style={styles.highlightWindowBox}>
                <Text style={styles.highlightWindowTitle}>
                  ⏱️ {isOdia ? 'ଆଜିର ନିର୍ଦ୍ଧାରିତ ପମ୍ପ ସମୟ:' : 'Next Operating Window:'}
                </Text>
                <Text style={styles.highlightWindowTime}>17:30 – 21:30 IST (4.0 hrs)</Text>
                <Text style={styles.highlightWindowSub}>
                  {isOdia
                    ? 'କେନାଲ ଆଉଟଲେଟ୍: ମାଇନର-୪ (୪୨ ପ୍ଲଟ୍ କ୍ଷେତ୍ର) • ପମ୍ପ ୧ ଚାଲୁ'
                    : 'Canal Outlet: Minor-4 Tail Reach (42 Plots) • VT-50HP Pump 1'}
                </Text>
              </View>

              {/* Tariff Breakdown Table */}
              <Text style={styles.subSectionTitle}>
                {isOdia ? 'TOD ବିଦ୍ୟୁତ ଦର ସ୍ଲାବ୍:' : 'TOD Tariff Energy Slabs:'}
              </Text>
              <View style={styles.tariffRow}>
                <View style={[styles.tariffPill, { backgroundColor: '#E0F2E9' }]}>
                  <Text style={styles.tariffPillLabel}>OFF-PEAK (22:00-06:00)</Text>
                  <Text style={styles.tariffPillRate}>₹3.20 / kWh</Text>
                  <Text style={styles.tariffPillSave}>38% Saved</Text>
                </View>
                <View style={[styles.tariffPill, { backgroundColor: '#F6F4EB' }]}>
                  <Text style={styles.tariffPillLabel}>NORMAL (06:00-18:00)</Text>
                  <Text style={styles.tariffPillRate}>₹5.20 / kWh</Text>
                  <Text style={styles.tariffPillSave}>Standard</Text>
                </View>
                <View style={[styles.tariffPill, { backgroundColor: '#FDEEE9' }]}>
                  <Text style={styles.tariffPillLabel}>PEAK (18:00-22:00)</Text>
                  <Text style={styles.tariffPillRate}>₹7.50 / kWh</Text>
                  <Text style={styles.tariffPillSave}>Rationed</Text>
                </View>
              </View>

              {/* Weather-Aware Rule Notice */}
              <View style={styles.weatherNoticeBox}>
                <Text style={styles.weatherNoticeTitle}>
                  🌧️ {isOdia ? 'ପାଣିପାଗ ସ୍ୱୟଂଚାଳିତ ନିୟମ:' : 'Weather-Aware Rule:'}
                </Text>
                <Text style={styles.weatherNoticeText}>
                  {isOdia
                    ? '୧୦ ମିମି ରୁ ଅଧିକ ବର୍ଷା ହେଲେ ପମ୍ପିଂ ସ୍ୱତଃ ସ୍ଥଗିତ ରହିବ, ଯାହାଦ୍ୱାରା ବିଦ୍ୟୁତ ଓ ଜଳ ଅପଚୟ ରୋକାଯାଏ।'
                    : 'Pumping auto-pauses when rainfall exceeds 10mm to prevent waterlogging & electricity waste.'}
                </Text>
              </View>

              <View style={styles.savingsBanner}>
                <Text style={styles.savingsBannerText}>
                  💰 {isOdia ? 'ମୋଟ ବିଦ୍ୟୁତ ସଞ୍ଚୟ: ₹୪୪,୫୯୦ (୩୮.୨% ଲାଭ)' : 'Net Cost Savings: ₹44,590 (38.2% vs Flat Baseline)'}
                </Text>
              </View>
            </View>

            {/* SECTION 2: WATER AND ENERGY AUDIT */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={styles.cardTitle}>
                    💧 {isOdia ? 'ଜଳ ଓ ଶକ୍ତି ଅଡିଟ୍' : 'Water & Energy Audit'}
                  </Text>
                  <Text style={styles.cardDesc}>
                    {isOdia
                      ? 'ରାଜ୍ୟ ସରକାରୀ ମାନଦଣ୍ଡ ତୁଳନାରେ କାର୍ଯ୍ୟଦକ୍ଷତା'
                      : 'Audited against Odisha Lift Irrigation design benchmarks'}
                  </Text>
                </View>
                <View style={[styles.solverPill, { backgroundColor: '#DCEFE3' }]}>
                  <Text style={[styles.solverPillText, { color: '#123D2C' }]}>BENCHMARK</Text>
                </View>
              </View>

              {/* Specific Energy Consumption (SEC) Stat */}
              <View style={styles.auditGrid}>
                <View style={styles.auditCell}>
                  <Text style={styles.auditCellLabel}>Specific Energy (SEC)</Text>
                  <Text style={styles.auditCellNum}>0.260</Text>
                  <Text style={styles.auditCellUnit}>kWh / 1,000 Litres</Text>
                  <View style={styles.benchmarkPill}>
                    <Text style={styles.benchmarkPillText}>Target: 0.280 (7.1% Better)</Text>
                  </View>
                </View>

                <View style={styles.auditCell}>
                  <Text style={styles.auditCellLabel}>Conveyance Loss</Text>
                  <Text style={styles.auditCellNum}>12.68%</Text>
                  <Text style={styles.auditCellUnit}>Intake to Tail Outlet</Text>
                  <View style={styles.benchmarkPill}>
                    <Text style={styles.benchmarkPillText}>Within 15% State Limit</Text>
                  </View>
                </View>
              </View>

              {/* Water Volume Flow Breakdown */}
              <View style={styles.volumeAuditBox}>
                <View style={styles.volumeRow}>
                  <Text style={styles.volTextLabel}>Total Water Pumped at Intake:</Text>
                  <Text style={styles.volTextVal}>14.2 Million L</Text>
                </View>
                <View style={styles.volumeRow}>
                  <Text style={styles.volTextLabel}>Water Delivered to Beneficiaries:</Text>
                  <Text style={styles.volTextVal}>12.4 Million L</Text>
                </View>
                <View style={styles.volumeRow}>
                  <Text style={styles.volTextLabel}>Total Energy Consumed:</Text>
                  <Text style={styles.volTextVal}>3,692 kWh</Text>
                </View>
                <View style={[styles.volumeRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.volTextLabel}>CO₂ Emissions Mitigated (CEA):</Text>
                  <Text style={[styles.volTextVal, { color: '#23865A' }]}>522 kg CO₂e</Text>
                </View>
              </View>
            </View>

            {/* SECTION 3: PUMP FLEET HEALTH & PREDICTIVE DIAGNOSTICS */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={styles.cardTitle}>
                    ⚙️ {isOdia ? 'ପମ୍ପ ସ୍ୱାସ୍ଥ୍ୟ ଓ ନିରୀକ୍ଷଣ' : 'Pump Fleet Health & Telemetry'}
                  </Text>
                  <Text style={styles.cardDesc}>
                    {isOdia
                      ? `${session?.schemeName || 'ଉଠା ଜଳସେଚନ ପ୍ରକଳ୍ପ'} • ସ୍ୱାସ୍ଥ୍ୟ ସ୍କୋର: ୮୮/୧୦୦ (ଗ୍ରେଡ୍ A)`
                      : `${session?.schemeName || 'Assigned Lift Scheme'} • Health Score: 88/100 (Grade A)`}
                  </Text>
                </View>
              </View>

              {/* Pump 1 */}
              <View style={styles.pumpCard}>
                <View style={styles.pumpHeader}>
                  <View style={styles.pumpNameRow}>
                    <View style={[styles.statusDot, { backgroundColor: '#23865A' }]} />
                    <Text style={styles.pumpName}>Pump 01 • VT-50HP (138 L/s)</Text>
                  </View>
                  <View style={[styles.pumpStatusBadge, { backgroundColor: '#DCEFE3' }]}>
                    <Text style={[styles.pumpStatusText, { color: '#123D2C' }]}>RUNNING</Text>
                  </View>
                </View>
                <View style={styles.telemetryRow}>
                  <Text style={styles.telemItem}>⚡ 58.4 A</Text>
                  <Text style={styles.telemItem}>🌡️ 64.2°C</Text>
                  <Text style={styles.telemItem}>〰️ 1.8 mm/s</Text>
                  <Text style={[styles.telemItem, { fontWeight: '700', color: '#23865A' }]}>
                    Health: 94%
                  </Text>
                </View>
              </View>

              {/* Pump 2 */}
              <View style={styles.pumpCard}>
                <View style={styles.pumpHeader}>
                  <View style={styles.pumpNameRow}>
                    <View style={[styles.statusDot, { backgroundColor: '#E7A23B' }]} />
                    <Text style={styles.pumpName}>Pump 02 • VT-50HP (138 L/s)</Text>
                  </View>
                  <View style={[styles.pumpStatusBadge, { backgroundColor: '#FFF3E0' }]}>
                    <Text style={[styles.pumpStatusText, { color: '#B7791F' }]}>STANDBY</Text>
                  </View>
                </View>
                <View style={styles.telemetryRow}>
                  <Text style={styles.telemItem}>⚡ Ready</Text>
                  <Text style={styles.telemItem}>🌡️ 32.0°C</Text>
                  <Text style={styles.telemItem}>〰️ 0.0 mm/s</Text>
                  <Text style={[styles.telemItem, { fontWeight: '700', color: '#B7791F' }]}>
                    Health: 91%
                  </Text>
                </View>
              </View>

              {/* Pump 3 */}
              <View style={styles.pumpCard}>
                <View style={styles.pumpHeader}>
                  <View style={styles.pumpNameRow}>
                    <View style={[styles.statusDot, { backgroundColor: '#D9534F' }]} />
                    <Text style={styles.pumpName}>Pump 03 • VT-75HP (210 L/s)</Text>
                  </View>
                  <View style={[styles.pumpStatusBadge, { backgroundColor: '#FDEEE9' }]}>
                    <Text style={[styles.pumpStatusText, { color: '#C0392B' }]}>WARNING</Text>
                  </View>
                </View>
                <View style={styles.telemetryRow}>
                  <Text style={styles.telemItem}>⚡ High Load</Text>
                  <Text style={[styles.telemItem, { color: '#C0392B' }]}>🌡️ 78.4°C</Text>
                  <Text style={[styles.telemItem, { color: '#C0392B' }]}>〰️ 5.6 mm/s</Text>
                  <Text style={[styles.telemItem, { fontWeight: '700', color: '#C0392B' }]}>
                    Health: 64%
                  </Text>
                </View>
                <Text style={styles.warningAlertText}>
                  ⚠️ Bearing vibration & high core winding temperature. Overhaul inspection requested.
                </Text>
              </View>
            </View>
          </>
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
    paddingTop: 14,
    paddingBottom: 8,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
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
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#EAE6DC',
    borderRadius: 16,
    padding: 4,
    marginHorizontal: 16,
    marginVertical: 10,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  segmentBtnTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  scroll: {
    paddingHorizontal: 16,
    paddingBottom: 155,
    gap: 16,
  },
  successBox: {
    backgroundColor: COLORS.mint,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#C2E4CD',
  },
  successText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  card: {
    backgroundColor: COLORS.cardBg, // #FFFFFF
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
    shadowColor: '#17251D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cardDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 12,
  },
  solverPill: {
    backgroundColor: '#EAF2E2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  solverPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#23865A',
  },
  highlightWindowBox: {
    backgroundColor: '#F6F4EB',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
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
    marginTop: 4,
  },
  highlightWindowSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  subSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  tariffRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  tariffPill: {
    flex: 1,
    padding: 10,
    borderRadius: 14,
    alignItems: 'center',
  },
  tariffPillLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tariffPillRate: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  tariffPillSave: {
    fontSize: 10,
    fontWeight: '600',
    color: '#23865A',
    marginTop: 2,
  },
  weatherNoticeBox: {
    backgroundColor: '#EEF4F8',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  weatherNoticeTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1D4F73',
  },
  weatherNoticeText: {
    fontSize: 11,
    color: '#3979A8',
    marginTop: 2,
    lineHeight: 16,
  },
  savingsBanner: {
    backgroundColor: '#EAF2E2',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
  },
  savingsBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#123D2C',
  },
  auditGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  auditCell: {
    flex: 1,
    backgroundColor: '#F6F4EB',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
  },
  auditCellLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  auditCellNum: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  auditCellUnit: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  benchmarkPill: {
    backgroundColor: '#DCEFE3',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 8,
  },
  benchmarkPillText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#123D2C',
  },
  volumeAuditBox: {
    backgroundColor: '#FAFAF8',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#ECE8DC',
  },
  volumeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE0',
  },
  volTextLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  volTextVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pumpCard: {
    backgroundColor: '#F9F8F4',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#ECE7DC',
  },
  pumpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  pumpNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  pumpName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pumpStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  pumpStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  telemetryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  telemItem: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  warningAlertText: {
    fontSize: 11,
    color: '#C0392B',
    marginTop: 6,
    lineHeight: 15,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  hoursRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  hourChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#F6F4EB',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  hourChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  hourChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  hourChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#F6F4EB',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 12,
  },
  volumeBox: {
    backgroundColor: '#EDF4E8',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  volumeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  volumeValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
  },
  urgencyRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  urgencyChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#F6F4EB',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  urgencyChipActive: {
    backgroundColor: '#1E231C',
    borderColor: '#1E231C',
  },
  urgencyText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  urgencyTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    minHeight: 50,
    paddingVertical: 14,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  requestItem: {
    backgroundColor: '#F9F8F4',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#ECE7DC',
  },
  reqTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  reqId: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusBadgeApproved: {
    backgroundColor: '#DCEFE3',
  },
  statusBadgePending: {
    backgroundColor: '#FFF3E0',
  },
  statusBadgeRejected: {
    backgroundColor: '#FDEEE9',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusTextApproved: {
    color: '#123D2C',
  },
  statusTextPending: {
    color: '#B7791F',
  },
  statusTextRejected: {
    color: '#C0392B',
  },
  reqMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  reqNotes: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: 2,
  },
  slotBadge: {
    backgroundColor: '#EAF2E2',
    padding: 8,
    borderRadius: 10,
    marginTop: 6,
  },
  slotText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#123D2C',
  },
  inlineTypeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  inlineTypeChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#F6F4EB',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
  },
  inlineTypeWaterActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  inlineTypeTicketActive: {
    backgroundColor: '#1E231C',
    borderColor: '#1E231C',
  },
  inlineTypeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  inlineTypeTextActive: {
    color: '#FFFFFF',
  },
  issueGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  issueChip: {
    width: '48%',
    backgroundColor: '#F6F4EB',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  issueChipActive: {
    backgroundColor: '#1E231C',
    borderColor: '#1E231C',
  },
  issueChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  issueChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  historyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statusScreenBtn: {
    backgroundColor: '#EDF4E8',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusScreenBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
});

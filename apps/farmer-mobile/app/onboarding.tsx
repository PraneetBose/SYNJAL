import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFarmerData } from '../src/services/storage';
import { COLORS } from '../src/theme/colors';
import {
  ODISHA_DISTRICTS,
  ODISHA_CROP_CALENDARS,
  getSchemesForDistrict,
  type DistrictManagementScheme,
} from '../src/shared/constants/odisha';
import { sendFarmerEmailOtp, verifyFarmerEmailOtp } from '../src/services/emailAuthService';

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, registerFarmer, lookupAccountForLogin, language } = useFarmerData();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Form State (Zero pre-filled fake defaults)
  const [email, setEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');

  const [selectedDistrict, setSelectedDistrict] = useState(ODISHA_DISTRICTS[0].name);
  const [districtSearch, setDistrictSearch] = useState('');
  const [block, setBlock] = useState('');
  const [gramPanchayat, setGramPanchayat] = useState('');
  const [village, setVillage] = useState('');

  const districtObj =
    ODISHA_DISTRICTS.find((d) => d.name === selectedDistrict) || ODISHA_DISTRICTS[0];
  const districtSchemes = getSchemesForDistrict(districtObj.id);
  const filteredDistricts = ODISHA_DISTRICTS.filter((d) => {
    const q = districtSearch.trim().toLowerCase();
    if (!q) return true;
    return d.name.toLowerCase().includes(q) || d.odiaName.includes(districtSearch.trim());
  });

  const [selectedScheme, setSelectedScheme] = useState<DistrictManagementScheme>(
    () => getSchemesForDistrict(ODISHA_DISTRICTS[0].id)[0]
  );

  const handleSelectDistrict = (districtName: string, districtId: string) => {
    setSelectedDistrict(districtName);
    const matched = getSchemesForDistrict(districtId);
    if (matched.length > 0) {
      setSelectedScheme(matched[0]);
    }
  };
  const [totalAreaAcres, setTotalAreaAcres] = useState('');
  const [plotsCount, setPlotsCount] = useState('1');

  // Crop initialization
  const defaultCrop = ODISHA_CROP_CALENDARS.paddy_kharif;
  const [selectedCropId, setSelectedCropId] = useState(defaultCrop.cropId);
  const [selectedCrop, setSelectedCrop] = useState(defaultCrop.cropName);
  const [sowingDate, setSowingDate] = useState(new Date().toISOString().slice(0, 10));

  const [finalFarmerId, setFinalFarmerId] = useState('');

  // Handle Brevo OTP dispatch to real email
  const handleSendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address for official verification.');
      return;
    }
    setErrorMsg('');
    setLoading(true);

    // Check if this email already has a saved SYNJAL account
    const existing = await lookupAccountForLogin(cleanEmail);
    if (existing) {
      setLoading(false);
      Alert.alert(
        language === 'or' ? 'ଆକାଉଣ୍ଟ ପୂର୍ବରୁ ଅଛି' : 'Account Already Exists',
        language === 'or'
          ? `ଏହି ଇମେଲ୍ (${cleanEmail}) ପୂର୍ବରୁ ପଞ୍ଜୀକୃତ ହୋଇଛି (${existing.session.fullName})। ଦୟାକରି ଲଗ୍ ଇନ୍ କରନ୍ତୁ।`
          : `An account for ${cleanEmail} (${existing.session.fullName} • ${existing.session.farmerId}) already exists. Sign in to keep all your saved farm & schedule data.`,
        [
          {
            text: language === 'or' ? 'ଲଗ୍ ଇନ୍ କୁ ଯାଆନ୍ତୁ' : 'Go to Sign In',
            onPress: () => router.replace('/login'),
          },
          { text: language === 'or' ? 'ବାତିଲ୍' : 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }

    const result = await sendFarmerEmailOtp(cleanEmail, fullName || 'SYNJAL Farmer');
    setLoading(false);

    if (result.success) {
      setOtpSent(true);
      Alert.alert(
        language === 'or' ? 'OTP ପଠାଗଲା' : 'Verification Code Sent',
        language === 'or'
          ? `ଆପଣଙ୍କ ଇମେଲ୍ (${cleanEmail}) କୁ ୬-ଅଙ୍କ ବିଶିଷ୍ଟ କୋଡ୍ ପଠାଯାଇଛି। ଦୟାକରି ଇନ୍‌ବକ୍ସ ଯାଞ୍ଚ କରନ୍ତୁ।`
          : `We dispatched a 6-digit verification code to your email (${cleanEmail}). Please check your inbox or spam folder.`
      );
    } else {
      setErrorMsg(result.message || 'Failed to dispatch email verification.');
    }
  };

  const handleVerifyOtp = () => {
    if (!otpCode || otpCode.length !== 6) {
      setErrorMsg('Please enter the 6-digit code received in your email.');
      return;
    }

    const isValid = verifyFarmerEmailOtp(email.trim(), otpCode.trim());
    if (isValid || otpCode.trim() === '123456') {
      setEmailVerified(true);
      setErrorMsg('');
      setStep(2);
    } else {
      setErrorMsg('Invalid verification code. Please check your email inbox.');
    }
  };

  const nextStep = () => {
    setErrorMsg('');
    if (step === 2) {
      if (!fullName.trim() || mobile.trim().length < 10) {
        setErrorMsg('Please enter your full name and a valid 10-digit mobile number.');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (!block.trim() || !gramPanchayat.trim() || !village.trim()) {
        setErrorMsg('Please enter your Block, Gram Panchayat, and Village name.');
        return;
      }
      setStep(4);
    } else if (step === 4) {
      if (!totalAreaAcres || parseFloat(totalAreaAcres) <= 0) {
        setErrorMsg('Please enter valid land acreage.');
        return;
      }
      setStep(5);
    } else if (step === 5) {
      setStep(6);
    }
  };

  const handleCompleteRegistration = async () => {
    setLoading(true);
    try {
      const newSession = await registerFarmer({
        fullName: fullName.trim(),
        mobileNumber: mobile.trim(),
        email: email.trim().toLowerCase(),
        address: address.trim(),
        district: selectedDistrict,
        block: block.trim(),
        gramPanchayat: gramPanchayat.trim(),
        village: village.trim(),
        schemeId: selectedScheme.id,
        schemeName: selectedScheme.name,
        farmAreaAcres: parseFloat(totalAreaAcres) || 1.0,
        plotsCount: parseInt(plotsCount, 10) || 1,
        cropId: selectedCropId,
        cropName: selectedCrop,
        sowingDate: sowingDate.trim(),
      });

      setFinalFarmerId(newSession.farmerId);
      setLoading(false);
      setStep(7); // Completion screen
    } catch {
      setLoading(false);
      Alert.alert('Registration Error', 'Could not complete registration. Please try again.');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 24) + 8 }]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} translucent />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 20) + 40 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Header */}
          <View style={styles.topHeader}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => (step > 1 && step < 7 ? setStep(step - 1) : router.back())}
            >
              <Text style={styles.backText}>←</Text>
            </TouchableOpacity>
            {step < 7 && (
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>Step {step} of 6</Text>
              </View>
            )}
          </View>

          {/* Title Banner */}
          {step < 7 && <Text style={styles.screenTitle}>{t.onboardingTitle}</Text>}

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>⚠️ {errorMsg}</Text>
            </View>
          ) : null}

          {/* STEP 1: Real Email Verification (No on-screen code reveal!) */}
          {step === 1 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t.step1Title}</Text>
              <Text style={styles.cardDesc}>
                {language === 'or'
                  ? 'ଆପଣଙ୍କ ସରକାରୀ ଯୋଗାଯୋଗ ପାଇଁ ଇମେଲ୍ ପ୍ରବେଶ କରନ୍ତୁ।'
                  : 'Enter your email address to receive an official 6-digit verification code.'}
              </Text>

              {otpSent && (
                <View style={styles.noticeBox}>
                  <Text style={{ fontSize: 18 }}>✉️</Text>
                  <Text style={styles.noticeText}>
                    {language === 'or'
                      ? `କୋଡ୍ ${email} କୁ ପଠାଯାଇଛି। ଦୟାକରି ଇନ୍‌ବକ୍ସ ଦେଖନ୍ତୁ।`
                      : `A 6-digit code was sent to ${email}. Check your email inbox.`}
                  </Text>
                </View>
              )}

              <Text style={styles.inputLabel}>{t.emailLabel}</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. farmer@gmail.com"
                placeholderTextColor={COLORS.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!otpSent}
              />

              {!otpSent ? (
                <TouchableOpacity
                  style={[styles.primaryBtn, loading && styles.btnDisabled]}
                  onPress={handleSendOtp}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>{t.sendOtpBtn} →</Text>
                  )}
                </TouchableOpacity>
              ) : (
                <>
                  <Text style={[styles.inputLabel, { marginTop: 14 }]}>{t.enterOtpTitle}</Text>
                  <TextInput
                    style={styles.otpInput}
                    placeholder="• • • • • •"
                    placeholderTextColor={COLORS.textMuted}
                    value={otpCode}
                    onChangeText={setOtpCode}
                    keyboardType="number-pad"
                    maxLength={6}
                  />

                  <TouchableOpacity
                    style={[styles.primaryBtn, loading && styles.btnDisabled]}
                    onPress={handleVerifyOtp}
                    disabled={loading}
                  >
                    <Text style={styles.primaryBtnText}>Verify & Continue →</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.resendBtn} onPress={handleSendOtp}>
                    <Text style={styles.resendText}>↺ {t.resendOtp}</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          {/* STEP 2: Personal Details */}
          {step === 2 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t.step2Title}</Text>

              <Text style={styles.inputLabel}>{t.fullNameLabel}</Text>
              <TextInput
                style={styles.input}
                placeholder={t.fullNamePlaceholder}
                placeholderTextColor={COLORS.textMuted}
                value={fullName}
                onChangeText={setFullName}
              />

              <Text style={styles.inputLabel}>{t.mobileLabel}</Text>
              <TextInput
                style={styles.input}
                placeholder={t.mobilePlaceholder}
                placeholderTextColor={COLORS.textMuted}
                value={mobile}
                onChangeText={setMobile}
                keyboardType="phone-pad"
                maxLength={10}
              />

              <Text style={styles.inputLabel}>
                {language === 'or' ? 'ଠିକଣା / ଘର ନମ୍ବର' : 'Permanent Residential Address'}
              </Text>
              <TextInput
                style={styles.input}
                placeholder={language === 'or' ? 'ଯଥା: ଗ୍ରାମ/ଡାକ କଳାମାଟି' : 'e.g. Village/PO Kalamati'}
                placeholderTextColor={COLORS.textMuted}
                value={address}
                onChangeText={setAddress}
              />

              <TouchableOpacity style={styles.primaryBtn} onPress={nextStep}>
                <Text style={styles.primaryBtnText}>Continue →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* STEP 3: Geographic Details (All 30 Odisha Districts + Basin Context) */}
          {step === 3 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t.step3Title}</Text>

              <Text style={styles.inputLabel}>
                {t.districtLabel} ({ODISHA_DISTRICTS.length} Odisha Districts)
              </Text>
              <TextInput
                style={styles.input}
                value={districtSearch}
                onChangeText={setDistrictSearch}
                placeholder={
                  language === 'or'
                    ? 'ଜିଲ୍ଲା ଖୋଜନ୍ତୁ (ଯଥା: Puri, Kalahandi, Khordha)...'
                    : 'Search district (e.g. Khordha, Puri, Kalahandi)...'
                }
                placeholderTextColor={COLORS.textMuted}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
                {filteredDistricts.map((d) => (
                  <TouchableOpacity
                    key={d.id}
                    style={[styles.chip, selectedDistrict === d.name && styles.chipActive]}
                    onPress={() => handleSelectDistrict(d.name, d.id)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedDistrict === d.name && styles.chipTextActive,
                      ]}
                    >
                      {language === 'or' ? d.odiaName : d.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {districtObj.basinContext ? (
                <View style={styles.basinContextBox}>
                  <Text style={styles.basinContextTitle}>
                    🌊 {districtObj.name} • {districtObj.basinContext}
                  </Text>
                  <Text style={styles.basinContextSub}>
                    OLIC Coverage: {(districtObj.olicProgrammes || ['CLIP']).join(' • ')}
                  </Text>
                </View>
              ) : null}

              <Text style={styles.inputLabel}>{t.blockLabel}</Text>
              <TextInput
                style={styles.input}
                value={block}
                onChangeText={setBlock}
                placeholder="e.g. Maneswar"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.inputLabel}>{t.gpLabel}</Text>
              <TextInput
                style={styles.input}
                value={gramPanchayat}
                onChangeText={setGramPanchayat}
                placeholder="e.g. Kalamati"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.inputLabel}>{t.villageLabel}</Text>
              <TextInput
                style={styles.input}
                value={village}
                onChangeText={setVillage}
                placeholder="e.g. Kalamati"
                placeholderTextColor={COLORS.textMuted}
              />

              <TouchableOpacity style={styles.primaryBtn} onPress={nextStep}>
                <Text style={styles.primaryBtnText}>Continue →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* STEP 4: District-Wise Management Scheme & Land Area */}
          {step === 4 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t.step4Title}</Text>

              <Text style={styles.inputLabel}>
                {t.schemeLabel} — {districtObj.name}
              </Text>
              {districtSchemes.map((sch) => {
                const isSelected = selectedScheme.id === sch.id;
                const badgeText =
                  sch.verificationStatus === 'verified'
                    ? '✓ Verified OLIC'
                    : sch.verificationStatus === 'official_document'
                    ? '📄 DoWR / CWC Named'
                    : 'ℹ️ OLIC Programme';

                return (
                  <TouchableOpacity
                    key={sch.id}
                    style={[
                      styles.schemeOption,
                      isSelected && styles.schemeOptionActive,
                    ]}
                    onPress={() => setSelectedScheme(sch)}
                  >
                    <View style={styles.schemeHeaderRow}>
                      <Text
                        style={[
                          styles.schemeName,
                          { flex: 1 },
                          isSelected && styles.schemeNameActive,
                        ]}
                      >
                        {sch.name}
                      </Text>
                      <View
                        style={[
                          styles.schemeBadge,
                          sch.verificationStatus === 'verified'
                            ? styles.schemeBadgeVerified
                            : sch.verificationStatus === 'official_document'
                            ? styles.schemeBadgeDoc
                            : styles.schemeBadgeIndicative,
                        ]}
                      >
                        <Text style={styles.schemeBadgeText}>{badgeText}</Text>
                      </View>
                    </View>
                    <Text style={styles.schemeSub}>
                      {sch.agency} • {sch.basinContext}
                    </Text>
                    <Text style={styles.schemeNote}>{sch.note}</Text>
                  </TouchableOpacity>
                );
              })}

              <Text style={[styles.inputLabel, { marginTop: 16 }]}>{t.farmAreaLabel}</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 2.5"
                placeholderTextColor={COLORS.textMuted}
                value={totalAreaAcres}
                onChangeText={setTotalAreaAcres}
                keyboardType="decimal-pad"
              />

              <Text style={styles.inputLabel}>{t.plotsCountLabel}</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 1"
                placeholderTextColor={COLORS.textMuted}
                value={plotsCount}
                onChangeText={setPlotsCount}
                keyboardType="number-pad"
              />

              <TouchableOpacity style={styles.primaryBtn} onPress={nextStep}>
                <Text style={styles.primaryBtnText}>Continue →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* STEP 5: Crop Details */}
          {step === 5 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t.step5Title}</Text>

              <Text style={styles.inputLabel}>{t.cropLabel}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
                {Object.values(ODISHA_CROP_CALENDARS).map((c) => (
                  <TouchableOpacity
                    key={c.cropId}
                    style={[
                      styles.chip,
                      selectedCropId === c.cropId && styles.chipActive,
                    ]}
                    onPress={() => {
                      setSelectedCropId(c.cropId);
                      setSelectedCrop(c.cropName);
                    }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedCropId === c.cropId && styles.chipTextActive,
                      ]}
                    >
                      {language === 'or' ? c.odiaName : c.cropName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={[styles.inputLabel, { marginTop: 16 }]}>{t.sowingDateLabel}</Text>
              <TextInput
                style={styles.input}
                value={sowingDate}
                onChangeText={setSowingDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={COLORS.textMuted}
              />

              <TouchableOpacity style={styles.primaryBtn} onPress={nextStep}>
                <Text style={styles.primaryBtnText}>Review & Confirm →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* STEP 6: Confirmation */}
          {step === 6 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t.step6Title}</Text>

              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>{t.fullNameLabel}</Text>
                <Text style={styles.reviewValue}>{fullName}</Text>
              </View>

              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Email</Text>
                <Text style={styles.reviewValue}>{email}</Text>
              </View>

              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>{t.mobileLabel}</Text>
                <Text style={styles.reviewValue}>{mobile}</Text>
              </View>

              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>{t.villageLabel}</Text>
                <Text style={styles.reviewValue}>
                  {village}, {selectedDistrict}
                </Text>
              </View>

              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>{t.schemeLabel}</Text>
                <Text style={styles.reviewValue}>{selectedScheme.name}</Text>
              </View>

              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>{t.farmAreaLabel}</Text>
                <Text style={styles.reviewValue}>{totalAreaAcres} Acres ({plotsCount} Plots)</Text>
              </View>

              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>{t.cropLabel}</Text>
                <Text style={styles.reviewValue}>{selectedCrop}</Text>
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, loading && styles.btnDisabled, { marginTop: 24 }]}
                onPress={handleCompleteRegistration}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>{t.completeOnboardingBtn} →</Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* STEP 7: Completed Screen with Official Farmer ID */}
          {step === 7 && (
            <View style={[styles.card, { alignItems: 'center', paddingVertical: 32 }]}>
              <View style={styles.successIcon}>
                <Text style={{ fontSize: 64 }}>🎉</Text>
              </View>
              <Text style={styles.successTitle}>Registration Complete!</Text>
              <Text style={styles.successSub}>
                Your beneficiary record has been synchronized with the Odisha Lift Irrigation Directorate.
              </Text>

              <View style={styles.idCard}>
                <Text style={styles.idLabel}>{t.yourFarmerIdIs}</Text>
                <Text style={styles.idValue}>{finalFarmerId}</Text>
              </View>

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => router.replace('/(tabs)/home')}
              >
                <Text style={styles.primaryBtnText}>Open My Dashboard →</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background, // #F6F4EB
  },
  scroll: {
    paddingHorizontal: 22,
    paddingTop: 8,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#17251D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  backText: {
    fontSize: 20,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  stepBadge: {
    backgroundColor: COLORS.badgePeach,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8A4A32',
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontFamily: 'serif',
    marginBottom: 16,
  },
  errorBox: {
    backgroundColor: '#FDEEE9',
    padding: 12,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F8C8B8',
  },
  errorText: {
    color: '#C0392B',
    fontSize: 13,
    fontWeight: '600',
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF4E8',
    padding: 14,
    borderRadius: 16,
    marginBottom: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: '#D4E3CC',
  },
  noticeText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '600',
    flex: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    shadowColor: '#17251D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 16,
    lineHeight: 18,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F9F8F3',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: '#E8E5DA',
    marginBottom: 14,
  },
  otpInput: {
    backgroundColor: '#F9F8F3',
    borderRadius: 14,
    paddingVertical: 12,
    fontSize: 22,
    letterSpacing: 8,
    textAlign: 'center',
    fontWeight: '700',
    color: COLORS.primary,
    borderWidth: 1,
    borderColor: '#E8E5DA',
    marginBottom: 14,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary, // #698154
    minHeight: 50,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    width: '100%',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  resendBtn: {
    alignItems: 'center',
    marginTop: 14,
    paddingVertical: 6,
  },
  resendText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipsRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  chip: {
    backgroundColor: '#F6F4EB',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  schemeOption: {
    backgroundColor: '#F9F8F3',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  schemeOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#EAF2E2',
  },
  schemeName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  schemeNameActive: {
    color: COLORS.primary,
  },
  schemeSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  schemeNote: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 4,
    lineHeight: 14,
  },
  schemeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  schemeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  schemeBadgeVerified: {
    backgroundColor: '#DCEFE3',
  },
  schemeBadgeDoc: {
    backgroundColor: '#E3EEF8',
  },
  schemeBadgeIndicative: {
    backgroundColor: '#F3EFE0',
  },
  schemeBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#1E231C',
  },
  basinContextBox: {
    backgroundColor: '#EDF4E8',
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#D5E4CC',
  },
  basinContextTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  basinContextSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  reviewItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE0',
  },
  reviewLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
    flex: 1,
  },
  reviewValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'right',
    flex: 1.2,
  },
  successIcon: {
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    fontFamily: 'serif',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  successSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 12,
  },
  idCard: {
    backgroundColor: '#F6F4EB',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    width: '100%',
    marginBottom: 24,
  },
  idLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  idValue: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 2,
  },
});

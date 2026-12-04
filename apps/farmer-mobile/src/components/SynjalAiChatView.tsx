import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Image as ImageIcon, Send, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFarmerData } from '../services/storage';
import { COLORS } from '../theme/colors';
import { executeCopilotQuery } from '../services/geminiCopilotService';
import { UserSession } from '../shared/types';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  odiaText?: string;
  imageUri?: string;
  time: string;
}

interface SynjalAiChatViewProps {
  onClose: () => void;
  closeIcon?: 'back' | 'close';
  isModal?: boolean;
}

export const SynjalAiChatView: React.FC<SynjalAiChatViewProps> = ({
  onClose,
  closeIcon = 'close',
  isModal = false,
}) => {
  const insets = useSafeAreaInsets();
  const {
    session,
    farm,
    crop,
    requests,
    language,
    soilReading,
    liveWeather,
    ruleRecommendation,
  } = useFarmerData();
  const scrollRef = useRef<ScrollView>(null);

  const isOdia = language === 'or';

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm_welcome',
      sender: 'assistant',
      text: `Hello ${session?.fullName || 'Farmer'}. I am SYNJAL Agro AI. Ask about irrigation timings, crop care, live tariff rates, or tap the Camera button to drop a field or leaf photo.`,
      odiaText: `ନମସ୍କାର ${session?.fullName || 'ଚାଷୀ ଭାଇ'}। ମୁଁ SYNJAL କୃଷି AI। ଆପଣ ଜଳସେଚନ ସମୟ, ଫସଲ ଯତ୍ନ, ବିଦ୍ୟୁତ ଦର ପଚାରିପାରିବେ କିମ୍ବା କ୍ୟାମେରାରୁ ଫଟୋ ପଠାଇ ପରୀକ୍ଷା କରିପାରିବେ।`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputPrompt, setInputPrompt] = useState('');
  const [attachedImage, setAttachedImage] = useState<{
    uri: string;
    base64?: string | null;
    mimeType?: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const sampleQuestionsEn = [
    'When should I irrigate my crop?',
    'What is my irrigation request status?',
    'Analyze leaf health from photo',
    'How do I reduce pump electricity bill?',
  ];

  const sampleQuestionsOr = [
    'ମୋ ଫସଲରେ କେବେ ପାଣି ଦେବି?',
    'ମୋ ଜଳସେଚନ ଆବେଦନର ସ୍ଥିତି କ’ଣ?',
    'ଫଟୋରୁ ପତ୍ର ସ୍ୱାସ୍ଥ୍ୟ ଯାଞ୍ଚ କରନ୍ତୁ',
    'ବିଦ୍ୟୁତ ବିଲ୍ କିପରି କମ୍ କରିବି?',
  ];

  const sampleQuestions = isOdia ? sampleQuestionsOr : sampleQuestionsEn;

  const pickFromCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          isOdia ? 'କ୍ୟାମେରା ଅନୁମତି ଆବଶ୍ୟକ' : 'Camera Permission Needed',
          isOdia
            ? 'ଫଟୋ ଉଠାଇବା ପାଇଁ ଦୟାକରି କ୍ୟାମେରା ଅନୁମତି ଦିଅନ୍ତୁ।'
            : 'Please allow camera access to capture crop or field photos.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.6,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        setAttachedImage({
          uri: asset.uri,
          base64: asset.base64,
          mimeType: asset.mimeType || 'image/jpeg',
        });
      }
    } catch {
      Alert.alert(
        isOdia ? 'ତ୍ରୁଟି' : 'Camera Error',
        isOdia ? 'କ୍ୟାମେରା ଖୋଲିବାରେ ସମସ୍ୟା ହେଲା।' : 'Could not open camera on this device.'
      );
    }
  };

  const pickFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          isOdia ? 'ଗ୍ୟାଲେରୀ ଅନୁମତି ଆବଶ୍ୟକ' : 'Photo Access Needed',
          isOdia
            ? 'ଫଟୋ ବାଛିବା ପାଇଁ ଦୟାକରି ଅନୁମତି ଦିଅନ୍ତୁ।'
            : 'Please grant photo library access to attach field photos.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.6,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        setAttachedImage({
          uri: asset.uri,
          base64: asset.base64,
          mimeType: asset.mimeType || 'image/jpeg',
        });
      }
    } catch {
      Alert.alert(
        isOdia ? 'ତ୍ରୁଟି' : 'Gallery Error',
        isOdia ? 'ଫଟୋ ବାଛିବାରେ ସମସ୍ୟା ହେଲା।' : 'Could not select image.'
      );
    }
  };

  const handleSend = async (customPrompt?: string) => {
    const rawPrompt = customPrompt ?? inputPrompt;
    const hasImage = Boolean(attachedImage);
    if ((!rawPrompt.trim() && !hasImage) || loading || !session) return;

    const effectivePrompt =
      rawPrompt.trim() ||
      (isOdia ? 'ଏହି କ୍ଷେତ/ଫସଲ ଫଟୋକୁ ବିଶ୍ଳେଷଣ କରନ୍ତୁ।' : 'Please analyze this farm/crop photo.');

    const currentAttachment = attachedImage;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      sender: 'user',
      text: effectivePrompt,
      imageUri: currentAttachment?.uri,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setAttachedImage(null);
    setLoading(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    try {
      const userSess: UserSession = {
        userId: `u_${session.farmerId}`,
        mobile: session.mobileNumber,
        role: 'farmer',
        fullName: session.fullName,
        language: session.language,
        onboardingCompleted: true,
        farmerId: session.farmerId,
        assignedDistrictId: session.district,
        assignedBlockId: session.block,
        assignedSchemeIds: [session.associatedSchemeId],
      };

      const res = await executeCopilotQuery({
        userSession: userSess,
        prompt: effectivePrompt,
        language: session.language,
        imageBase64: currentAttachment?.base64 || undefined,
        imageMimeType: currentAttachment?.mimeType || 'image/jpeg',
        farmerContext: {
          farmerName: session.fullName,
          farmerId: session.farmerId,
          village: session.village,
          district: session.district,
          schemeName: session.schemeName,
          farmName: farm?.name,
          totalAreaAcres: farm?.totalAreaAcres,
          soilType: farm?.plots?.[0]?.soilType,
          cropId: crop?.cropId,
          cropName: crop?.cropName,
          cropSeason: crop?.season,
          sowingDate: crop?.sowingDate,
          currentStageName: crop?.currentStageName,
          currentStageDay: crop?.currentStageDay,
          recommendedDepthMm: crop?.recommendedDepthMm,
          requestsCount: requests.length,
          latestRequestHours: requests[0]?.requestedHours,
          latestRequestStatus: requests[0]?.status,
          soilMoisturePercent: soilReading?.moisturePercent ?? null,
          soilMoistureRecordedAtIso: soilReading?.recordedAt ?? null,
          et0MmPerDay: liveWeather.status === 'live' ? liveWeather.todayEt0MmPerDay : null,
          forecastRainfall24hMm:
            liveWeather.status === 'live' ? liveWeather.forecastRainfall24hMm : null,
          recentRainfallMm:
            liveWeather.status === 'live' ? liveWeather.recentRainfallMm : null,
          ruleRecommendation,
        },
      });

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        sender: 'assistant',
        text: res.answer,
        odiaText: res.odiaAnswer,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      const err: ChatMessage = {
        id: `err_${Date.now()}`,
        sender: 'assistant',
        text: isOdia
          ? 'ସର୍ଭର ସହିତ ଯୋଗାଯୋଗ ହୋଇପାରିଲା ନାହିଁ। ଦୟାକରି ଇଣ୍ଟରନେଟ୍ ଯାଞ୍ଚ କରନ୍ତୁ।'
          : 'Unable to connect right now. Please check network connectivity.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, err]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        !isModal && { paddingTop: Math.max(insets.top, 24) },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header (NO third-party AI branding) */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={onClose}
          activeOpacity={0.7}
        >
          <Text style={styles.backIcon}>{closeIcon === 'back' ? '←' : '✕'}</Text>
        </TouchableOpacity>

        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.headerTitle}>
            {isOdia ? 'SYNJAL କୃଷି AI' : 'SYNJAL Agro AI'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {isOdia
              ? 'ଫସଲ ସ୍ୱାସ୍ଥ୍ୟ, ଫଟୋ ପରୀକ୍ଷା ଓ ଜଳସେଚନ ସହାୟକ'
              : 'Irrigation, Crop Vision & Tariff Assistant'}
          </Text>
        </View>

        <View style={styles.badgePill}>
          <Text style={styles.badgeText}>SYNJAL AI</Text>
        </View>
      </View>

      {/* Messages Feed */}
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((m) => {
          const isUser = m.sender === 'user';
          const displayText = isUser
            ? m.text
            : isOdia
            ? m.odiaText || m.text
            : m.text;

          return (
            <View
              key={m.id}
              style={[
                styles.msgBubble,
                isUser ? styles.userBubble : styles.assistantBubble,
              ]}
            >
              {m.imageUri && (
                <Image source={{ uri: m.imageUri }} style={styles.chatImage} resizeMode="cover" />
              )}
              <Text style={isUser ? styles.userText : styles.assistantText}>
                {displayText}
              </Text>
              <Text style={isUser ? styles.userTime : styles.assistantTime}>{m.time}</Text>
            </View>
          );
        })}

        {loading && (
          <View style={styles.loadingBubble}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.loadingText}>
              {isOdia
                ? 'ତଥ୍ୟ ଓ ଫଟୋ ବିଶ୍ଳେଷଣ କରାଯାଉଛି...'
                : 'Analyzing field data & image...'}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Quick Prompts */}
      <View style={styles.suggestedWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestedScroll}>
          {sampleQuestions.map((q, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.suggestedChip}
              onPress={() => handleSend(q)}
            >
              <Text style={styles.suggestedText}>{q}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Attached Photo Preview Bar */}
      {attachedImage && (
        <View style={styles.attachmentPreviewBar}>
          <Image source={{ uri: attachedImage.uri }} style={styles.attachmentThumb} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.attachmentTitle}>
              {isOdia ? 'ଫଟୋ ସଂଲଗ୍ନ ହୋଇଛି' : 'Photo attached for AI inspection'}
            </Text>
            <Text style={styles.attachmentSub}>
              {isOdia ? 'ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ କିମ୍ବା ସିଧାସଳଖ ପଠାନ୍ତୁ' : 'Ask a question or tap send directly'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.removeAttachBtn}
            onPress={() => setAttachedImage(null)}
          >
            <X size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}

      {/* Input Bar with Camera + Gallery + Send */}
      <View
        style={[
          styles.inputBar,
          { paddingBottom: isModal ? Math.max(insets.bottom, 12) : Math.max(insets.bottom, 14) },
        ]}
      >
        <TouchableOpacity
          style={styles.mediaBtn}
          onPress={pickFromCamera}
          activeOpacity={0.75}
        >
          <Camera size={20} color={COLORS.primary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.mediaBtn}
          onPress={pickFromGallery}
          activeOpacity={0.75}
        >
          <ImageIcon size={20} color={COLORS.primary} />
        </TouchableOpacity>

        <TextInput
          style={styles.textInput}
          placeholder={isOdia ? 'ପ୍ରଶ୍ନ ପଚାରନ୍ତୁ କିମ୍ବା ଫଟୋ ପଠାନ୍ତୁ...' : 'Ask SYNJAL AI or drop a photo...'}
          placeholderTextColor="#9AA092"
          value={inputPrompt}
          onChangeText={setInputPrompt}
        />

        <TouchableOpacity
          style={styles.sendBtn}
          onPress={() => handleSend()}
          activeOpacity={0.85}
        >
          <Send size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EAE7DD',
    backgroundColor: COLORS.background,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EAE7DD',
  },
  backIcon: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  headerSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  badgePill: {
    backgroundColor: '#EAF2E2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CDE0C0',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.5,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  msgBubble: {
    maxWidth: '86%',
    padding: 13,
    borderRadius: 20,
    marginBottom: 4,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 6,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: '#EBE8DF',
    shadowColor: '#17251D',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  chatImage: {
    width: 210,
    height: 150,
    borderRadius: 12,
    marginBottom: 8,
  },
  userText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
  },
  assistantText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    lineHeight: 20,
  },
  userTime: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 10,
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  assistantTime: {
    color: COLORS.textMuted,
    fontSize: 10,
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  loadingBubble: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    gap: 8,
    borderWidth: 1,
    borderColor: '#EBE8DF',
  },
  loadingText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  suggestedWrapper: {
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#ECE8DC',
  },
  suggestedScroll: {
    paddingHorizontal: 14,
    gap: 8,
  },
  suggestedChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E1D6',
  },
  suggestedText: {
    fontSize: 12,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  attachmentPreviewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 14,
    marginBottom: 8,
    padding: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DCE6D4',
  },
  attachmentThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  attachmentTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  attachmentSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  removeAttachBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#718078',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 8,
    gap: 8,
  },
  mediaBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E1D6',
  },
  textInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: '#E8E5DA',
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
});

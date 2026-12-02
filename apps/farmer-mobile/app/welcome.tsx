import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Modal,
  Dimensions,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Path,
  G,
  Defs,
  LinearGradient,
  Stop,
  Rect,
  Circle,
  Line,
} from 'react-native-svg';
import { useFarmerData } from '../src/services/storage';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('screen');
const CANVAS_HEIGHT = SCREEN_HEIGHT + 120; // Extends well past any device navigation bar

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language, setLanguage } = useFarmerData();

  const isOdia = language === 'or';
  const [langModalVisible, setLangModalVisible] = useState(false);

  const handleSelectLanguage = (lang: 'en' | 'or') => {
    setLanguage(lang);
    setLangModalVisible(false);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#DFE8D7" translucent />

      {/* FULL-SCREEN FULL-BLEED VECTOR SVG ARTWORK */}
      <Svg
        width={SCREEN_WIDTH}
        height={CANVAS_HEIGHT}
        style={StyleSheet.absoluteFillObject}
        viewBox={`0 0 ${SCREEN_WIDTH} ${CANVAS_HEIGHT}`}
      >
        <Defs>
          {/* Gentle Sky Gradient: Soft sage green to pale olive */}
          <LinearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#DFE7D8" />
            <Stop offset="35%" stopColor="#D5E0CC" />
            <Stop offset="65%" stopColor="#C9D7BF" />
            <Stop offset="100%" stopColor="#B6CCA7" />
          </LinearGradient>

          {/* Organic Leaf Top Gradient */}
          <LinearGradient id="topLeafGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#2E4326" />
            <Stop offset="100%" stopColor="#435D36" />
          </LinearGradient>
        </Defs>

        {/* 1. Base Canvas Sky */}
        <Rect width={SCREEN_WIDTH} height={CANVAS_HEIGHT} fill="url(#skyGrad)" />

        {/* 2. Top-Left Organic Dark Green Leaf Wave & Curving Shapes */}
        <Path
          d={`M 0 0 L ${SCREEN_WIDTH * 0.44} 0 C ${SCREEN_WIDTH * 0.34} 38, ${SCREEN_WIDTH * 0.20} 68, ${SCREEN_WIDTH * 0.26} 105 C ${SCREEN_WIDTH * 0.30} 130, ${SCREEN_WIDTH * 0.22} 150, 0 168 Z`}
          fill="url(#topLeafGrad)"
        />
        <Path
          d={`M 0 0 L ${SCREEN_WIDTH * 0.36} 0 C ${SCREEN_WIDTH * 0.25} 42, ${SCREEN_WIDTH * 0.13} 72, 0 120 Z`}
          fill="#3B5330"
          opacity={0.88}
        />
        {/* Floating leaf tip at top left */}
        <Path
          d={`M ${SCREEN_WIDTH * 0.04} 145 C ${SCREEN_WIDTH * 0.08} 115, ${SCREEN_WIDTH * 0.16} 125, ${SCREEN_WIDTH * 0.18} 140 C ${SCREEN_WIDTH * 0.14} 170, ${SCREEN_WIDTH * 0.06} 165, ${SCREEN_WIDTH * 0.04} 145 Z`}
          fill="#445D37"
        />

        {/* 3. Distant Rolling Hill (Layer 1) */}
        <Path
          d={`M 0 ${SCREEN_HEIGHT * 0.54} C ${SCREEN_WIDTH * 0.35} ${SCREEN_HEIGHT * 0.52}, ${SCREEN_WIDTH * 0.65} ${SCREEN_HEIGHT * 0.48}, ${SCREEN_WIDTH} ${SCREEN_HEIGHT * 0.44} L ${SCREEN_WIDTH} ${CANVAS_HEIGHT} L 0 ${CANVAS_HEIGHT} Z`}
          fill="#BDCFB4"
          opacity={0.8}
        />

        {/* 4. Mid-Ground Rolling Hill (Layer 2) */}
        <Path
          d={`M 0 ${SCREEN_HEIGHT * 0.59} C ${SCREEN_WIDTH * 0.25} ${SCREEN_HEIGHT * 0.56}, ${SCREEN_WIDTH * 0.55} ${SCREEN_HEIGHT * 0.60}, ${SCREEN_WIDTH} ${SCREEN_HEIGHT * 0.53} L ${SCREEN_WIDTH} ${CANVAS_HEIGHT} L 0 ${CANVAS_HEIGHT} Z`}
          fill="#8CA37D"
        />

        {/* 5. Agricultural Cottage & Tree on the Mid Hill */}
        <G transform={`translate(${SCREEN_WIDTH * 0.68}, ${SCREEN_HEIGHT * 0.525})`}>
          {/* House body */}
          <Rect x="0" y="8" width="36" height="18" fill="#44593C" rx="1" />
          {/* Gable Roof */}
          <Path d="M -3 8 L 18 -4 L 39 8 Z" fill="#2E4127" />
          {/* Door */}
          <Rect x="15" y="14" width="7" height="12" fill="#2E4127" />
          {/* Windows */}
          <Rect x="5" y="12" width="6" height="6" fill="#A8BE9A" />
          <Rect x="26" y="12" width="6" height="6" fill="#A8BE9A" />

          {/* Deciduous Shade Tree Beside Cottage */}
          <Rect x="52" y="10" width="4" height="16" fill="#2E4127" rx="1" />
          <Circle cx="54" cy="5" r="13" fill="#364C2E" />
          <Circle cx="47" cy="8" r="9" fill="#3B5333" />
          <Circle cx="61" cy="7" r="9" fill="#2F4327" />
        </G>

        {/* 6. Terraced Agricultural Crop Furrows (Layer 3) */}
        <Path
          d={`M 0 ${SCREEN_HEIGHT * 0.63} C ${SCREEN_WIDTH * 0.30} ${SCREEN_HEIGHT * 0.61}, ${SCREEN_WIDTH * 0.65} ${SCREEN_HEIGHT * 0.64}, ${SCREEN_WIDTH} ${SCREEN_HEIGHT * 0.56} L ${SCREEN_WIDTH} ${CANVAS_HEIGHT} L 0 ${CANVAS_HEIGHT} Z`}
          fill="#5B764D"
        />
        <Path
          d={`M 0 ${SCREEN_HEIGHT * 0.66} C ${SCREEN_WIDTH * 0.28} ${SCREEN_HEIGHT * 0.63}, ${SCREEN_WIDTH * 0.60} ${SCREEN_HEIGHT * 0.67}, ${SCREEN_WIDTH} ${SCREEN_HEIGHT * 0.59} L ${SCREEN_WIDTH} ${CANVAS_HEIGHT} L 0 ${CANVAS_HEIGHT} Z`}
          fill="#4D673F"
        />
        <Path
          d={`M 0 ${SCREEN_HEIGHT * 0.685} C ${SCREEN_WIDTH * 0.28} ${SCREEN_HEIGHT * 0.65}, ${SCREEN_WIDTH * 0.60} ${SCREEN_HEIGHT * 0.69}, ${SCREEN_WIDTH} ${SCREEN_HEIGHT * 0.61} L ${SCREEN_WIDTH} ${CANVAS_HEIGHT} L 0 ${CANVAS_HEIGHT} Z`}
          fill="#435B37"
        />
        <Path
          d={`M 0 ${SCREEN_HEIGHT * 0.705} C ${SCREEN_WIDTH * 0.28} ${SCREEN_HEIGHT * 0.67}, ${SCREEN_WIDTH * 0.60} ${SCREEN_HEIGHT * 0.72}, ${SCREEN_WIDTH} ${SCREEN_HEIGHT * 0.63} L ${SCREEN_WIDTH} ${CANVAS_HEIGHT} L 0 ${CANVAS_HEIGHT} Z`}
          fill="#3A4F2F"
        />
        <Path
          d={`M 0 ${SCREEN_HEIGHT * 0.725} C ${SCREEN_WIDTH * 0.25} ${SCREEN_HEIGHT * 0.69}, ${SCREEN_WIDTH * 0.58} ${SCREEN_HEIGHT * 0.74}, ${SCREEN_WIDTH} ${SCREEN_HEIGHT * 0.65} L ${SCREEN_WIDTH} ${CANVAS_HEIGHT} L 0 ${CANVAS_HEIGHT} Z`}
          fill="#314427"
        />

        {/* 7. DEEP FOREGROUND HILL - Fills 100% SEAMLESSLY to bottom of canvas */}
        <Path
          d={`M 0 ${SCREEN_HEIGHT * 0.69} C ${SCREEN_WIDTH * 0.35} ${SCREEN_HEIGHT * 0.74}, ${SCREEN_WIDTH * 0.70} ${SCREEN_HEIGHT * 0.73}, ${SCREEN_WIDTH} ${SCREEN_HEIGHT * 0.68} L ${SCREEN_WIDTH} ${CANVAS_HEIGHT} L 0 ${CANVAS_HEIGHT} Z`}
          fill="#23351C"
        />
        <Path
          d={`M 0 ${SCREEN_HEIGHT * 0.715} C ${SCREEN_WIDTH * 0.35} ${SCREEN_HEIGHT * 0.76}, ${SCREEN_WIDTH * 0.70} ${SCREEN_HEIGHT * 0.75}, ${SCREEN_WIDTH} ${SCREEN_HEIGHT * 0.71} L ${SCREEN_WIDTH} ${CANVAS_HEIGHT} L 0 ${CANVAS_HEIGHT} Z`}
          fill="#172714"
        />

        {/* 8. Bottom-Right Leaf Accent on foreground */}
        <Path
          d={`M ${SCREEN_WIDTH * 0.70} ${CANVAS_HEIGHT} C ${SCREEN_WIDTH * 0.78} ${SCREEN_HEIGHT * 0.90}, ${SCREEN_WIDTH * 0.90} ${SCREEN_HEIGHT * 0.88}, ${SCREEN_WIDTH} ${SCREEN_HEIGHT * 0.91} L ${SCREEN_WIDTH} ${CANVAS_HEIGHT} Z`}
          fill="#253C1D"
        />
      </Svg>

      {/* TOP HEADER: TRANSLUCENT LANGUAGE DROPDOWN */}
      <View style={[styles.topHeader, { paddingTop: Math.max(insets.top, 24) + 6 }]}>
        <View />
        <TouchableOpacity
          style={styles.langPill}
          onPress={() => setLangModalVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.langPillGlobe}>🌐</Text>
          <Text style={styles.langPillText}>{isOdia ? 'ଓଡ଼ିଆ' : 'English'}</Text>
          <Text style={styles.langPillArrow}>▼</Text>
        </TouchableOpacity>
      </View>

      {/* CENTER BRANDING & EDITORIAL COPY (EXACT REPLICA) */}
      <View style={styles.brandingCenter}>
        {/* SYNJAL LOGO: Leaves + IoT/Wi-Fi Broadcast Wave Arcs */}
        <View style={styles.logoWrapper}>
          <Svg width={80} height={70} viewBox="0 0 80 70">
            {/* Left Leaf */}
            <Path
              d="M 40 52 C 32 49, 16 41, 15 24 C 14 11, 27 9, 40 25 C 40 38, 40 52, 40 52 Z"
              fill="#5A7D45"
            />
            {/* Right Leaf */}
            <Path
              d="M 40 52 C 44 49, 56 41, 55 26 C 54 15, 45 13, 40 25 C 40 38, 40 52, 40 52 Z"
              fill="#3B582C"
            />
            {/* Center stem division */}
            <Line x1="40" y1="25" x2="40" y2="52" stroke="#DFE7D8" strokeWidth="1.5" />

            {/* 3 Wi-Fi / IoT Broadcast Arcs radiating above the right leaf */}
            {/* Arc 1 (Inner) */}
            <Path
              d="M 47 21 A 10 10 0 0 1 58 13"
              fill="none"
              stroke="#5A7D45"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Arc 2 (Middle) */}
            <Path
              d="M 47 14 A 17 17 0 0 1 65 4"
              fill="none"
              stroke="#5A7D45"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Arc 3 (Outer) */}
            <Path
              d="M 47 7 A 24 24 0 0 1 72 -5"
              fill="none"
              stroke="#5A7D45"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </Svg>
        </View>

        {/* Brand Name: SYNJAL */}
        <Text style={styles.brandTitle}>SYNJAL</Text>

        {/* Subtitle with Horizontal Dividing Rules */}
        <View style={styles.subtitleRow}>
          <View style={styles.subLine} />
          <Text style={styles.networkSubtitle}>SMART YIELD NETWORK</Text>
          <View style={styles.subLine} />
        </View>

        {/* Three Value Pillars */}
        <Text style={styles.threePillars}>
          {isOdia
            ? 'ଜଳସେଚନ   •   ଫସଲ ସ୍ୱାସ୍ଥ୍ୟ   •   ସ୍ଥାୟୀ କୃଷି'
            : 'Irrigation   •   Crop Health   •   Sustainable Farming'}
        </Text>
      </View>

      {/* BOTTOM ACTION AREA: Seamless Deep Forest Green Background */}
      <View
        style={[
          styles.bottomActions,
          { paddingBottom: Math.max(insets.bottom, 24) + 16 },
        ]}
      >
        {/* Continue to Sign In Pill Button */}
        <TouchableOpacity
          style={styles.continuePillBtn}
          onPress={() => router.push('/login')}
          activeOpacity={0.88}
        >
          <Text style={styles.continuePillText}>
            {isOdia ? 'ଲଗ୍ ଇନ୍ କରନ୍ତୁ →' : 'Continue to Sign In →'}
          </Text>
        </TouchableOpacity>

        {/* Registration Link: New Farmer? Register for SYNJAL ID */}
        <TouchableOpacity
          style={styles.registerLinkTouch}
          onPress={() => router.push('/onboarding')}
          activeOpacity={0.8}
        >
          <Text style={styles.registerPromptText}>
            {isOdia ? 'ନୂତନ ଚାଷୀ? ' : 'New Farmer? '}
            <Text style={styles.registerUnderlineText}>
              {isOdia ? 'SYNJAL ID ପାଇଁ ପଞ୍ଜୀକରଣ କରନ୍ତୁ' : 'Register for SYNJAL ID'}
            </Text>
          </Text>
        </TouchableOpacity>
      </View>

      {/* LANGUAGE SELECTION DROPDOWN MODAL */}
      <Modal
        visible={langModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLangModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setLangModalVisible(false)}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Language / ଭାଷା ବାଛନ୍ତୁ</Text>
              <TouchableOpacity onPress={() => setLangModalVisible(false)}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Option 1: English */}
            <TouchableOpacity
              style={[
                styles.langOptionItem,
                !isOdia && styles.langOptionActive,
              ]}
              onPress={() => handleSelectLanguage('en')}
            >
              <View style={styles.langOptionLeft}>
                <Text style={{ fontSize: 22, marginRight: 12 }}>🇬🇧</Text>
                <View>
                  <Text style={[styles.langOptionName, !isOdia && styles.langOptionNameActive]}>
                    English
                  </Text>
                  <Text style={styles.langOptionSub}>Default language</Text>
                </View>
              </View>
              {!isOdia && <Text style={styles.checkMark}>✓</Text>}
            </TouchableOpacity>

            {/* Option 2: Odia */}
            <TouchableOpacity
              style={[
                styles.langOptionItem,
                isOdia && styles.langOptionActive,
              ]}
              onPress={() => handleSelectLanguage('or')}
            >
              <View style={styles.langOptionLeft}>
                <Text style={{ fontSize: 22, marginRight: 12 }}>🇮🇳</Text>
                <View>
                  <Text style={[styles.langOptionName, isOdia && styles.langOptionNameActive]}>
                    ଓଡ଼ିଆ (Odia)
                  </Text>
                  <Text style={styles.langOptionSub}>ରାଜ୍ୟ ସରକାରୀ ଭାଷା</Text>
                </View>
              </View>
              {isOdia && <Text style={styles.checkMark}>✓</Text>}
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#172714', // Solid deep forest green matches bottom hill seamlessly!
    justifyContent: 'space-between',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  langPillGlobe: {
    fontSize: 12,
    marginRight: 5,
  },
  langPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#283E28',
    marginRight: 4,
  },
  langPillArrow: {
    fontSize: 9,
    color: '#283E28',
    opacity: 0.8,
  },
  brandingCenter: {
    alignItems: 'center',
    paddingHorizontal: 24,
    marginTop: -SCREEN_HEIGHT * 0.12,
    zIndex: 10,
  },
  logoWrapper: {
    marginBottom: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: 8,
    color: '#162817',
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif-medium',
    marginBottom: 10,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    width: '100%',
  },
  subLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#7A8F76',
    maxWidth: 48,
  },
  networkSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 3,
    color: '#283E28',
    marginHorizontal: 10,
    textAlign: 'center',
  },
  threePillars: {
    fontSize: 12,
    fontWeight: '500',
    color: '#4A6048',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  bottomActions: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  continuePillBtn: {
    backgroundColor: '#F3F6ED', // exact light cream/off-white from reference
    width: '100%',
    paddingVertical: 18,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
    marginBottom: 16,
  },
  continuePillText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#182C18', // deep forest green text
    letterSpacing: 0.3,
  },
  registerLinkTouch: {
    paddingVertical: 6,
  },
  registerPromptText: {
    fontSize: 13,
    color: '#DCE8D3', // soft muted cream-green
    fontWeight: '500',
  },
  registerUnderlineText: {
    color: '#A8D272', // fresh bright leaf green
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 44 : 28,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#17251D',
  },
  modalCloseText: {
    fontSize: 18,
    color: '#718078',
    padding: 4,
  },
  langOptionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#F8F6F0',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EAE6DC',
  },
  langOptionActive: {
    borderColor: '#698154',
    backgroundColor: '#EDF4E8',
  },
  langOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  langOptionName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#17251D',
  },
  langOptionNameActive: {
    color: '#698154',
  },
  langOptionSub: {
    fontSize: 12,
    color: '#718078',
    marginTop: 2,
  },
  checkMark: {
    fontSize: 18,
    color: '#698154',
    fontWeight: '800',
  },
});

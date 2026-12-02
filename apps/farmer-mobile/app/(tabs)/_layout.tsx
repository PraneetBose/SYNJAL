import React, { useState, useRef, useEffect } from 'react';
import { Tabs } from 'expo-router';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Animated,
} from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Sprout, CloudSun, Gauge, Settings } from 'lucide-react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { useFarmerData } from '../../src/services/storage';
import { COLORS } from '../../src/theme/colors';
import { FluidAiChatModal } from '../../src/components/FluidAiChatModal';

/**
 * Custom SYNJAL Liquid-Glass Pill Bottom Navbar + Floating AI Launcher
 * Inspired by iOS frosted pill navigation bar + fluidic floating AI orb on top-right
 */
function LiquidGlassTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [aiModalOpen, setAiModalOpen] = useState(false);

  // Subtle floating breath animation for the AI orb
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const bottomOffset = Math.max(insets.bottom, 12);

  const renderIcon = (routeName: string, isFocused: boolean) => {
    const color = isFocused ? '#1F391D' : '#4C594B';
    const strokeWidth = isFocused ? 2.4 : 1.9;
    const size = 20;

    switch (routeName) {
      case 'home':
        return <Home size={size} color={color} strokeWidth={strokeWidth} />;
      case 'farm':
        return <Sprout size={size} color={color} strokeWidth={strokeWidth} />;
      case 'insights':
        return <CloudSun size={size} color={color} strokeWidth={strokeWidth} />;
      case 'irrigation':
        return <Gauge size={size} color={color} strokeWidth={strokeWidth} />;
      case 'profile':
        return <Settings size={size} color={color} strokeWidth={strokeWidth} />;
      default:
        return <Home size={size} color={color} strokeWidth={strokeWidth} />;
    }
  };

  return (
    <>
      {/* FLOATING AI ICON JUST ABOVE RIGHT SIDE OF BOTTOM NAVBAR */}
      <Animated.View
        style={[
          styles.floatingAiWrapper,
          {
            bottom: bottomOffset + 74,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        <TouchableOpacity
          style={styles.floatingAiBtn}
          onPress={() => setAiModalOpen(true)}
          activeOpacity={0.85}
          accessibilityLabel="Open SYNJAL Agro AI"
        >
          {/* Custom Leaf + Neural Spark Icon (Zero third-party branding) */}
          <Svg width={26} height={26} viewBox="0 0 28 28">
            <Path
              d="M 14 4 C 15.2 9.2 18.8 12.8 24 14 C 18.8 15.2 15.2 18.8 14 24 C 12.8 18.8 9.2 15.2 4 14 C 9.2 12.8 12.8 9.2 14 4 Z"
              fill="#F6F8F2"
            />
            <Circle cx="22" cy="6" r="2.2" fill="#A8D272" />
          </Svg>
        </TouchableOpacity>
      </Animated.View>

      {/* FLOATING LIQUID-GLASS CAPSULE NAVBAR */}
      <View style={[styles.floatingBarContainer, { bottom: bottomOffset }]}>
        <View style={styles.pillGlassBar}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const label =
              options.tabBarLabel !== undefined
                ? String(options.tabBarLabel)
                : options.title !== undefined
                ? options.title
                : route.name;

            const isFocused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <TouchableOpacity
                key={route.key}
                style={[styles.tabItem, isFocused && styles.tabItemFocused]}
                onPress={onPress}
                activeOpacity={0.75}
              >
                {renderIcon(route.name, isFocused)}
                <Text
                  style={[styles.tabLabel, isFocused && styles.tabLabelFocused]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* FLUIDIC AI CHAT OVERLAY */}
      <FluidAiChatModal visible={aiModalOpen} onClose={() => setAiModalOpen(false)} />
    </>
  );
}

export default function TabLayout() {
  const { t } = useFarmerData();

  return (
    <Tabs
      tabBar={(props) => <LiquidGlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="home" options={{ title: t.tabHome }} />
      <Tabs.Screen name="farm" options={{ title: t.tabFields }} />
      <Tabs.Screen name="insights" options={{ title: t.tabWeather }} />
      <Tabs.Screen name="irrigation" options={{ title: t.tabUsage }} />
      <Tabs.Screen name="profile" options={{ title: t.tabMore }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  floatingBarContainer: {
    position: 'absolute',
    left: 14,
    right: 14,
    alignItems: 'center',
    zIndex: 40,
  },
  pillGlassBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    height: 64,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 34,
    backgroundColor: Platform.OS === 'ios' ? 'rgba(247, 246, 240, 0.88)' : 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.98)',
    shadowColor: '#162817',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 14,
  },
  tabItem: {
    flex: 1,
    height: '100%',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 2,
  },
  tabItemFocused: {
    backgroundColor: 'rgba(105, 129, 84, 0.16)',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#5B6759',
  },
  tabLabelFocused: {
    color: '#182C18',
    fontWeight: '700',
  },
  floatingAiWrapper: {
    position: 'absolute',
    right: 18,
    zIndex: 45,
  },
  floatingAiBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#1E331A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(220, 239, 227, 0.45)',
    shadowColor: '#162817',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
  },
});

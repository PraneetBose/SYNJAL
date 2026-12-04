import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FarmerProvider } from '../src/services/storage';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <FarmerProvider>
        <StatusBar style="dark" backgroundColor="#F6F4EB" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#F6F4EB' },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="welcome" />
          <Stack.Screen name="login" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="copilot" />
          <Stack.Screen name="energy-ticker" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="request-status" />
          <Stack.Screen name="water-advisor" />
        </Stack>
      </FarmerProvider>
    </SafeAreaProvider>
  );
}

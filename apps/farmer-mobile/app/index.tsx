import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useFarmerData } from '../src/services/storage';
import WelcomeScreen from './welcome';

export default function IndexScreen() {
  const router = useRouter();
  const { session, isLoading } = useFarmerData();

  useEffect(() => {
    if (!isLoading && session) {
      if (!session.onboardingCompleted) {
        router.replace('/onboarding');
      } else {
        router.replace('/(tabs)/home');
      }
    }
  }, [session, isLoading, router]);

  // Immediately render the authentic SYNJAL WelcomeScreen with ZERO delay and ZERO flash
  return <WelcomeScreen />;
}

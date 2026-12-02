import React from 'react';
import { useRouter } from 'expo-router';
import { SynjalAiChatView } from '../src/components/SynjalAiChatView';

export default function CopilotScreen() {
  const router = useRouter();
  return <SynjalAiChatView onClose={() => router.back()} closeIcon="back" />;
}

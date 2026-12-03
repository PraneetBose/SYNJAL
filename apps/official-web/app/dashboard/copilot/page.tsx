'use client';

import React, { useState } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import {
  Bot,
  Send,
  Sparkles,
  ShieldCheck,
  Globe2,
  Layers,
  Wrench,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  odiaText?: string;
  toolsUsed?: string[];
  dataEnvelope?: string;
  timestamp: string;
}

export default function CopilotPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg_welcome',
      sender: 'assistant',
      text: `Hello ${user?.fullName || 'Officer'}. I am your JalSetu AI Copilot, governed strictly by your official jurisdiction (${user?.role.toUpperCase()}). You can ask me regarding crop conditions, water-energy audits, pump health anomalies, or weather advisories.`,
      odiaText: `ନମସ୍କାର ${user?.fullName || 'ଅଧିକାରୀ ମହୋଦୟ'}। ମୁଁ ଆପଣଙ୍କର ଜଳସେତୁ ଏଆଇ ସହାୟକ। ଆପଣ ଫସଲ ସ୍ଥିତି, ଜଳ-ଶକ୍ତି ଅଡିଟ, ପମ୍ପ ସ୍ୱାସ୍ଥ୍ୟ କିମ୍ବା ପାଣିପାଗ ସତର୍କତା ସମ୍ପର୍କରେ ପଚାରିପାରିବେ।`,
      toolsUsed: ['get_user_profile', 'get_scheme_status'],
      dataEnvelope: `Role: ${user?.role} • Jurisdiction: ${user?.assignedDistrictId || 'Odisha Statewide'}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputPrompt, setInputPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeLang, setActiveLang] = useState<'en' | 'or'>(user?.language === 'or' ? 'or' : 'en');

  const suggestedPrompts = [
    "Summarize this month's water-energy audit (kWh per 1,000L)",
    'Which pumps have active warnings or overdue maintenance?',
    'Explain the scheme health score and savings vs 2024 baseline',
    'What is the IMD weather and rainfall advisory for my schemes?',
  ];

  const handleSend = async (textToSend?: string) => {
    const prompt = textToSend || inputPrompt;
    if (!prompt.trim() || loading || !user) return;

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      sender: 'user',
      text: prompt,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setLoading(true);

    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userSession: user,
          prompt,
          language: activeLang,
        }),
      });

      const data = await res.json();

      const assistantMsg: ChatMessage = {
        id: `msg_a_${Date.now()}`,
        sender: 'assistant',
        text: data.answer || 'Query completed within authorized boundary.',
        odiaText: data.odiaAnswer,
        toolsUsed: data.toolsExecuted || [],
        dataEnvelope: data.authorizedContextSummary,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: `msg_err_${Date.now()}`,
        sender: 'assistant',
        text: 'An error occurred while querying the authorized backend copilot service.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col rounded-2xl border border-[#E3EAE5] bg-white shadow-sm overflow-hidden">
      {/* Copilot Header */}
      <div className="flex items-center justify-between border-b border-[#E3EAE5] bg-[#FDFEFE] px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#123D2C] text-white shadow">
            <Bot className="h-5 w-5 text-[#DCEFE3]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-base text-[#17251D]">JalSetu Gemini AI Copilot</h2>
              <span className="rounded bg-[#DCEFE3] px-2 py-0.5 text-[10px] font-bold text-[#123D2C] uppercase">
                {user?.role} Mode
              </span>
            </div>
            <p className="text-xs text-[#718078]">
              Role-governed intelligence • Backend authorized tools only • Bilingual (English / ଓଡ଼ିଆ)
            </p>
          </div>
        </div>

        {/* Language switch */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveLang(activeLang === 'en' ? 'or' : 'en')}
            className="flex items-center gap-1.5 rounded-xl border border-[#CBDAD0] bg-[#F6F8F4] px-3 py-1.5 text-xs font-semibold text-[#123D2C] hover:bg-gray-100"
          >
            <Globe2 className="h-3.5 w-3.5 text-[#23865A]" />
            <span>Display: {activeLang === 'or' ? 'ଓଡ଼ିଆ' : 'English'}</span>
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((m) => {
          const isUser = m.sender === 'user';
          return (
            <div key={m.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-2xl rounded-2xl p-4 text-xs leading-relaxed space-y-2 ${
                  isUser
                    ? 'bg-[#123D2C] text-white rounded-br-none shadow-sm'
                    : 'bg-[#F6F8F4] text-[#17251D] border border-[#E3EAE5] rounded-bl-none shadow-sm'
                }`}
              >
                {/* Text Content */}
                <p className="font-normal whitespace-pre-wrap">
                  {activeLang === 'or' && m.odiaText ? m.odiaText : m.text}
                </p>

                {/* If Odia is available and English is displayed, offer bilingual toggle */}
                {!isUser && m.odiaText && activeLang === 'en' && (
                  <p className="font-odia text-[11px] text-[#23865A] border-t border-[#CBDAD0] pt-2">
                    {m.odiaText}
                  </p>
                )}

                {/* Backend Tool Execution Audit Info */}
                {!isUser && m.toolsUsed && m.toolsUsed.length > 0 && (
                  <div className="border-t border-[#E3EAE5] pt-2 text-[10px] text-[#718078] space-y-1">
                    <div className="flex items-center gap-1 font-semibold text-[#123D2C]">
                      <ShieldCheck className="h-3 w-3 text-[#23865A]" />
                      <span>Authorized Backend Tools: {m.toolsUsed.join(', ')}</span>
                    </div>
                    {m.dataEnvelope && (
                      <div className="italic text-[#718078]">
                        Context Envelope: {m.dataEnvelope}
                      </div>
                    )}
                  </div>
                )}

                <div className={`text-[10px] ${isUser ? 'text-[#8FD3B2]' : 'text-[#9CA3AF]'} text-right`}>
                  {m.timestamp}
                </div>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-none border border-[#E3EAE5] bg-[#F6F8F4] p-4 text-xs text-[#718078] flex items-center gap-2">
              <Sparkles className="h-4 w-4 animate-spin text-[#23865A]" />
              <span>Consulting authorized telemetry, crop calendars, and weather models...</span>
            </div>
          </div>
        )}
      </div>

      {/* Suggested Prompts Pill Tray */}
      <div className="border-t border-[#E3EAE5] bg-[#FDFEFE] px-6 py-2.5 overflow-x-auto">
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[11px] font-bold text-[#718078] flex-shrink-0">Suggested:</span>
          {suggestedPrompts.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(p)}
              className="flex-shrink-0 rounded-full border border-[#CBDAD0] bg-white px-3 py-1 text-[11px] font-medium text-[#17251D] hover:border-[#23865A] hover:bg-[#F1F8F4]"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <div className="border-t border-[#E3EAE5] p-4 bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-3"
        >
          <input
            type="text"
            placeholder={
              activeLang === 'or'
                ? 'ଜଳସେତୁ ଏଆଇ ସହାୟକଙ୍କୁ ପ୍ରଶ୍ନ ପଚାରନ୍ତୁ...'
                : 'Ask JalSetu Copilot about irrigation, pump status, audits, or crop stages...'
            }
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            className="flex-1 rounded-xl border border-[#CBDAD0] bg-[#FDFEFE] px-4 py-3 text-xs text-[#17251D] focus:border-[#23865A] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !inputPrompt.trim()}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#123D2C] text-white shadow hover:bg-[#1A533C] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

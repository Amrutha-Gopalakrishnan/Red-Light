import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Sparkles,
  Trash2,
  ShieldAlert,
  Lock,
} from 'lucide-react';
import type {
  ChatMessage,
  CycleSummary,
  DailyLog,
  UserSettings,
} from '../types/cycle';
import { SUGGESTED_QUESTIONS, askCycleCareAI } from '../lib/cycleCareAI';

interface AICareViewProps {
  messages: ChatMessage[];
  summary: CycleSummary;
  dailyLogs: DailyLog[];
  settings: UserSettings;
  onAddMessage: (msg: ChatMessage) => Promise<void>;
  onClearChat: () => Promise<void>;
  onTogglePersonalization: (allowed: boolean) => Promise<void>;
}

export const AICareView: React.FC<AICareViewProps> = ({
  messages,
  summary,
  dailyLogs,
  settings,
  onAddMessage,
  onClearChat,
  onTogglePersonalization,
}) => {
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
    };
    setInput('');
    await onAddMessage(userMsg);

    setIsTyping(true);
    try {
      const response = await askCycleCareAI(
        trimmed,
        summary,
        dailyLogs,
        settings
      );
      const aiMsg: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: response.content,
        timestamp: Date.now(),
        isSafetyAlert: response.isSafetyAlert,
      };
      await onAddMessage(aiMsg);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-10.5rem)] min-h-[420px] animate-fade-slide">
      {/* Header Card */}
      <div className="rounded-[24px] bg-[var(--cc-surface)] p-3.5 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)] mb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[var(--cc-primary)] to-[var(--cc-accent)] text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--cc-text)]">Red Light AI</h2>
              <p className="text-[11px] text-[var(--cc-muted)]">
                Menstrual wellness companion • Educational info only
              </p>
            </div>
          </div>

          {messages.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={async () => {
                    await onClearChat();
                    setConfirmClear(false);
                  }}
                  className="rounded-xl bg-red-500 px-2.5 py-1 text-[11px] font-semibold text-white"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-xl bg-[var(--cc-surface-2)] px-2 py-1 text-[11px] text-[var(--cc-text)]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="p-2 rounded-xl hover:bg-[var(--cc-surface-2)] text-[var(--cc-muted)]"
                aria-label="Clear chat"
                title="Clear chat"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {/* Explicit Personalization Consent Toggle */}
        <label className="mt-2.5 pt-2.5 border-t border-[var(--cc-border)] flex items-center justify-between gap-2 cursor-pointer">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--cc-muted)]">
            <Lock className="w-3.5 h-3.5 text-[var(--cc-accent)] shrink-0" />
            Personalize with my local cycle &amp; symptom history
          </span>
          <input
            type="checkbox"
            checked={settings.aiPersonalizationAllowed}
            onChange={(e) => onTogglePersonalization(e.target.checked)}
            className="h-4 w-4 accent-[var(--cc-accent)]"
          />
        </label>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1 pb-2">
        {messages.length === 0 && (
          <div className="rounded-[24px] bg-[var(--cc-surface)] border border-[var(--cc-border)] p-4 space-y-3 shadow-[var(--cc-shadow-sm)]">
            <p className="text-xs text-[var(--cc-muted)] leading-relaxed">
              Hi! I&apos;m <strong className="text-[var(--cc-text)]">Red Light AI</strong>. Ask me about period cramps,
              heating pad tips, gentle stretches, nutrition, hydration, PMS, or cycle phases.
              I work offline too—and never diagnose or prescribe medication.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendQuery(q)}
                  className="rounded-2xl bg-[var(--cc-surface-2)] hover:opacity-90 border border-[var(--cc-border)] px-3 py-1.5 text-left text-xs font-medium text-[var(--cc-accent)] transition"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-[var(--cc-accent)] text-white rounded-br-sm shadow-xs'
                  : msg.isSafetyAlert
                    ? 'bg-red-500/12 border border-red-500/30 text-[var(--cc-text)] rounded-bl-sm'
                    : 'bg-[var(--cc-surface)] border border-[var(--cc-border)] text-[var(--cc-text)] rounded-bl-sm shadow-[var(--cc-shadow-sm)]'
              }`}
            >
              {msg.isSafetyAlert && (
                <div className="flex items-center gap-1.5 font-semibold text-red-500 mb-1">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Medical Attention Recommended</span>
                </div>
              )}
              {msg.content}
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm bg-[var(--cc-surface)] border border-[var(--cc-border)] px-4 py-2.5 text-xs text-[var(--cc-muted)]">
              CycleCare AI is thinking...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuery(input);
        }}
        className="mt-2 flex items-center gap-2 rounded-2xl bg-[var(--cc-surface)] p-1.5 border border-[var(--cc-border-strong)] shadow-[var(--cc-shadow-sm)]"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Red Light AI..."
          className="flex-1 bg-transparent px-3 py-2 text-sm text-[var(--cc-text)] placeholder:text-[var(--cc-faint)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || isTyping}
          className="rounded-xl bg-[var(--cc-accent)] p-2.5 text-white disabled:opacity-40 transition"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

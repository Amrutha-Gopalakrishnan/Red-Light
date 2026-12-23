import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Home,
  Calendar as CalendarIcon,
  Sparkles,
  BarChart3,
  Settings as SettingsIcon,
  WifiOff,
  Download,
  Sun,
  Moon,
} from 'lucide-react';
import type {
  ChatMessage,
  DailyLog,
  PeriodEntry,
  UserSettings,
} from './types/cycle';
import {
  DEFAULT_SETTINGS,
  clearAllPeriods,
  clearChatMessages,
  deletePeriod,
  exportHistoryAsJSON,
  exportPeriodsAsCSV,
  getAllDailyLogs,
  getAllPeriods,
  getChatMessages,
  getSettings,
  saveChatMessage,
  saveDailyLog,
  savePeriod,
  saveSettings,
} from './lib/db';
import { getCycleSummary } from './lib/cycleEngine';
import { getTodayISO } from './lib/dateUtils';
import {
  checkAndSendDuePeriodReminders,
  checkAndSendHydrationReminder,
  checkAndSendPeriodQuoteNotification,
} from './lib/notifications';
import { DashboardView } from './components/DashboardView';
import { CalendarView } from './components/CalendarView';
import { AICareView } from './components/AICareView';
import { InsightsView } from './components/InsightsView';
import { SettingsView } from './components/SettingsView';
import { PeriodModal } from './components/PeriodModal';
import { DailyLogModal } from './components/DailyLogModal';

type TabId = 'home' | 'calendar' | 'ai' | 'insights' | 'settings';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [loading, setLoading] = useState(true);
  const [periods, setPeriods] = useState<PeriodEntry[]>([]);
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  // Modals
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<PeriodEntry | null>(null);
  const [defaultPeriodDate, setDefaultPeriodDate] = useState<string | undefined>(
    undefined
  );

  const [dailyLogDate, setDailyLogDate] = useState<string | null>(null);

  const todayISO = getTodayISO();

  // Initial load from IndexedDB
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [p, d, s, c] = await Promise.all([
          getAllPeriods(),
          getAllDailyLogs(),
          getSettings(),
          getChatMessages(),
        ]);
        if (!mounted) return;
        setPeriods(p);
        setDailyLogs(d);
        setSettings(s);
        setChatMessages(c);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Listen to OS dark mode changes when colorMode === 'system'
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedMode: 'light' | 'dark' =
    settings.colorMode === 'system'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : settings.colorMode;

  // Theme & Dark/Light mode attribute + meta theme-color sync
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.setAttribute('data-mode', resolvedMode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', resolvedMode === 'dark' ? '#110F1A' : '#FAF9F6');
    }
  }, [settings.theme, resolvedMode]);

  // Online / Offline & PWA install prompt listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const summary = useMemo(
    () => getCycleSummary(periods, settings, todayISO),
    [periods, settings, todayISO]
  );

  useEffect(() => {
    if (loading) return;
    void checkAndSendDuePeriodReminders(summary, settings, todayISO);
    void checkAndSendPeriodQuoteNotification(summary, settings, todayISO);
  }, [loading, summary, settings, todayISO]);

  useEffect(() => {
    if (loading || !settings.hydrationReminders.enabled) return;
    void checkAndSendHydrationReminder(settings);
    const id = window.setInterval(() => {
      void checkAndSendHydrationReminder(settings);
    }, 60_000);
    return () => window.clearInterval(id);
  }, [loading, settings]);

  const todayLog = useMemo(
    () => dailyLogs.find((l) => l.date === todayISO),
    [dailyLogs, todayISO]
  );

  const handleSavePeriod = useCallback(async (entry: PeriodEntry) => {
    await savePeriod(entry);
    const all = await getAllPeriods();
    setPeriods(all);
  }, []);

  const handleDeletePeriod = useCallback(async (id: string) => {
    await deletePeriod(id);
    const all = await getAllPeriods();
    setPeriods(all);
  }, []);

  const handleSaveDailyLog = useCallback(async (log: DailyLog) => {
    await saveDailyLog(log);
    const all = await getAllDailyLogs();
    setDailyLogs(all);
  }, []);

  const handleUpdateSettings = useCallback(async (next: UserSettings) => {
    setSettings(next);
    await saveSettings(next);
  }, []);

  const handleToggleQuickDarkMode = () => {
    const nextMode = resolvedMode === 'dark' ? 'light' : 'dark';
    void handleUpdateSettings({
      ...settings,
      colorMode: nextMode,
      updatedAt: Date.now(),
    });
  };

  const handleAddChatMessage = useCallback(async (msg: ChatMessage) => {
    setChatMessages((prev) => [...prev, msg]);
    await saveChatMessage(msg);
  }, []);

  const handleClearChat = useCallback(async () => {
    await clearChatMessages();
    setChatMessages([]);
  }, []);

  const handleDeleteAllHistory = useCallback(async () => {
    await clearAllPeriods();
    setPeriods([]);
  }, []);

  const handleIncrementWater = useCallback(async () => {
    const existing = todayLog ?? {
      date: todayISO,
      symptoms: [],
      waterGlasses: 0,
      updatedAt: Date.now(),
    };
    await handleSaveDailyLog({
      ...existing,
      waterGlasses: (existing.waterGlasses ?? 0) + 1,
      updatedAt: Date.now(),
    });
  }, [todayLog, todayISO, handleSaveDailyLog]);

  const handleLogPeriodToday = () => {
    const active = periods.find(
      (p) => !p.isMissedOrIrregular && p.startDate <= todayISO && !p.endDate
    );
    if (active) {
      setEditingPeriod(active);
      setDefaultPeriodDate(undefined);
    } else {
      setEditingPeriod(null);
      setDefaultPeriodDate(todayISO);
    }
    setPeriodModalOpen(true);
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const json = exportHistoryAsJSON(periods, dailyLogs);
    triggerDownload(json, `redlight-backup-${todayISO}.json`, 'application/json');
  };

  const handleExportCSV = () => {
    const csv = exportPeriodsAsCSV(periods);
    triggerDownload(csv, `redlight-periods-${todayISO}.csv`, 'text/csv');
  };

  const handleInstallPWA = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const navItems: Array<{ id: TabId; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
    { id: 'ai', label: 'AI Care', icon: Sparkles },
    { id: 'insights', label: 'Insights', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-dvh bg-[var(--cc-bg)] text-[var(--cc-text)] flex flex-col">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-[var(--cc-surface-glass)] backdrop-blur-xl border-b border-[var(--cc-border)]">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/icons/redlight-logo.jpg"
              alt="Red Light Logo"
              className="w-8 h-8 rounded-2xl object-cover border border-[var(--cc-border-strong)] shadow-sm"
            />
            <div>
              <h1 className="text-base font-bold tracking-tight text-[var(--cc-text)] leading-none">
                Red Light
              </h1>
              <span className="text-[10px] font-medium text-[var(--cc-muted)]">
                Cycle &amp; Care Companion
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-600 dark:text-amber-300">
                <WifiOff className="w-3 h-3" />
                Offline
              </span>
            )}
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPWA}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--cc-surface-2)] border border-[var(--cc-border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cc-accent)]"
              >
                <Download className="w-3 h-3" />
                Install
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleQuickDarkMode}
              className="p-2 rounded-2xl bg-[var(--cc-surface)] border border-[var(--cc-border)] text-[var(--cc-text)] shadow-2xs active:scale-95 transition"
              aria-label={resolvedMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={resolvedMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {resolvedMode === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-[var(--cc-accent)]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-md w-full mx-auto px-4 pt-4 pb-24">
        {loading ? (
          <div className="py-16 text-center text-xs text-[var(--cc-muted)]">
            Loading your private cycle data...
          </div>
        ) : (
          <>
            {activeTab === 'home' && (
              <DashboardView
                summary={summary}
                todayLog={todayLog}
                settings={settings}
                onLogPeriodToday={handleLogPeriodToday}
                onOpenSymptomSheet={() => setDailyLogDate(todayISO)}
                onOpenAICare={() => setActiveTab('ai')}
                onIncrementWater={handleIncrementWater}
              />
            )}
            {activeTab === 'calendar' && (
              <CalendarView
                periods={periods}
                dailyLogs={dailyLogs}
                summary={summary}
                onAddPeriod={(date) => {
                  setEditingPeriod(null);
                  setDefaultPeriodDate(date);
                  setPeriodModalOpen(true);
                }}
                onEditPeriod={(entry) => {
                  setEditingPeriod(entry);
                  setDefaultPeriodDate(undefined);
                  setPeriodModalOpen(true);
                }}
                onDeletePeriod={handleDeletePeriod}
                onOpenDailyLog={(dateISO) => setDailyLogDate(dateISO)}
              />
            )}
            {activeTab === 'ai' && (
              <AICareView
                messages={chatMessages}
                summary={summary}
                dailyLogs={dailyLogs}
                settings={settings}
                onAddMessage={handleAddChatMessage}
                onClearChat={handleClearChat}
                onTogglePersonalization={(allowed) =>
                  handleUpdateSettings({
                    ...settings,
                    aiPersonalizationAllowed: allowed,
                    updatedAt: Date.now(),
                  })
                }
              />
            )}
            {activeTab === 'insights' && (
              <InsightsView
                periods={periods}
                dailyLogs={dailyLogs}
                summary={summary}
              />
            )}
            {activeTab === 'settings' && (
              <SettingsView
                settings={settings}
                periodCount={periods.length}
                canInstallPWA={Boolean(installPrompt)}
                onInstallPWA={handleInstallPWA}
                onUpdateSettings={handleUpdateSettings}
                onExportJSON={handleExportJSON}
                onExportCSV={handleExportCSV}
                onDeleteAllHistory={handleDeleteAllHistory}
                onClearChatHistory={handleClearChat}
              />
            )}
          </>
        )}
      </main>

      {/* Sculpted Bottom Dock (reference-inspired center dome) */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-[var(--cc-nav-glass)] backdrop-blur-xl border-t border-[var(--cc-border)] safe-bottom"
      >
        <div className="max-w-md mx-auto grid grid-cols-5 items-end px-2 pt-1.5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const isCenter = item.id === 'ai';
            if (isCenter) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="flex flex-col items-center justify-center -mt-4 pb-1"
                  aria-label="Red Light AI"
                >
                  <span
                    className={`w-12 h-12 rounded-full flex items-center justify-center text-white transition active:scale-95 ${
                      active ? 'scale-105' : ''
                    }`}
                    style={{
                      background: 'linear-gradient(135deg, var(--cc-primary), #FF8A4C)',
                      boxShadow: '0 8px 24px -4px var(--cc-glow)',
                    }}
                  >
                    <Icon className="w-5 h-5 stroke-[2.2]" />
                  </span>
                  <span
                    className={`text-[10px] mt-1 ${
                      active ? 'text-[var(--cc-primary)] font-semibold' : 'text-[var(--cc-muted)]'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition ${
                  active
                    ? 'text-[var(--cc-primary)] font-semibold'
                    : 'text-[var(--cc-faint)] hover:text-[var(--cc-muted)]'
                }`}
              >
                <span
                  className={`px-3 py-1 rounded-full transition ${
                    active ? 'bg-[var(--cc-primary)]/14' : ''
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                </span>
                <span className="text-[10px] mt-0.5">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <PeriodModal
        key={editingPeriod?.id ?? defaultPeriodDate ?? 'new-period'}
        isOpen={periodModalOpen}
        initialEntry={editingPeriod}
        defaultStartDate={defaultPeriodDate}
        onClose={() => setPeriodModalOpen(false)}
        onSave={handleSavePeriod}
      />

      <DailyLogModal
        key={dailyLogDate ?? 'daily-closed'}
        isOpen={dailyLogDate !== null}
        dateISO={dailyLogDate ?? todayISO}
        existingLog={
          dailyLogDate ? dailyLogs.find((l) => l.date === dailyLogDate) : undefined
        }
        onClose={() => setDailyLogDate(null)}
        onSave={handleSaveDailyLog}
      />
    </div>
  );
}

export default App;

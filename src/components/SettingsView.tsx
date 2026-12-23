import React, { useState } from 'react';
import {
  Bell,
  Droplets,
  Download,
  Trash2,
  ShieldCheck,
  Smartphone,
  Sliders,
  Info,
  AlertTriangle,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import {
  HYDRATION_MESSAGES,
  type ColorMode,
  type HydrationInterval,
  type ThemePreference,
  type UserSettings,
} from '../types/cycle';
import {
  getNotificationCapabilities,
  requestNotificationPermission,
  sendLocalNotification,
} from '../lib/notifications';

interface SettingsViewProps {
  settings: UserSettings;
  periodCount: number;
  canInstallPWA: boolean;
  onInstallPWA: () => Promise<void>;
  onUpdateSettings: (next: UserSettings) => Promise<void>;
  onExportJSON: () => void;
  onExportCSV: () => void;
  onDeleteAllHistory: () => Promise<void>;
  onClearChatHistory: () => Promise<void>;
}

const INTERVAL_OPTIONS: Array<{ label: string; value: HydrationInterval }> = [
  { label: '30 min', value: 30 },
  { label: '45 min', value: 45 },
  { label: '1 hour', value: 60 },
  { label: '1.5 hours', value: 90 },
  { label: '2 hours', value: 120 },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  periodCount,
  canInstallPWA,
  onInstallPWA,
  onUpdateSettings,
  onExportJSON,
  onExportCSV,
  onDeleteAllHistory,
  onClearChatHistory,
}) => {
  const [permStatus, setPermStatus] = useState(() => getNotificationCapabilities());
  const [testNotice, setTestNotice] = useState('');
  const [confirmDeleteHistory, setConfirmDeleteHistory] = useState(false);
  const [confirmClearChat, setConfirmClearChat] = useState(false);
  const [cycleInput, setCycleInput] = useState(() => String(settings.averageCycleLength));
  const [periodInput, setPeriodInput] = useState(() => String(settings.averagePeriodDuration));

  const commitCycleLength = (raw: string) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) {
      setCycleInput(String(settings.averageCycleLength));
      return;
    }
    const clamped = Math.max(15, Math.min(60, parsed));
    setCycleInput(String(clamped));
    onUpdateSettings({
      ...settings,
      averageCycleLength: clamped,
      updatedAt: Date.now(),
    });
  };

  const commitPeriodDuration = (raw: string) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) {
      setPeriodInput(String(settings.averagePeriodDuration));
      return;
    }
    const clamped = Math.max(1, Math.min(15, parsed));
    setPeriodInput(String(clamped));
    onUpdateSettings({
      ...settings,
      averagePeriodDuration: clamped,
      updatedAt: Date.now(),
    });
  };

  const refreshCaps = () => setPermStatus(getNotificationCapabilities());

  const handleEnableNotifications = async () => {
    await requestNotificationPermission();
    refreshCaps();
  };

  const handleTestNotification = async () => {
    const ok = await sendLocalNotification(
      'Red Light Test Notification',
      'Notifications are working on this device while Red Light is active.',
      'redlight-test'
    );
    setTestNotice(
      ok
        ? 'Test notification sent! Check your device notification shade.'
        : 'Could not send notification. Make sure permission is granted and browser notifications are enabled.'
    );
    refreshCaps();
  };

  const toggleDayBefore = (day: number) => {
    const exists = settings.periodReminders.daysBefore.includes(day);
    const nextDays = exists
      ? settings.periodReminders.daysBefore.filter((d) => d !== day)
      : [...settings.periodReminders.daysBefore, day].sort((a, b) => a - b);
    onUpdateSettings({
      ...settings,
      periodReminders: { ...settings.periodReminders, daysBefore: nextDays },
      updatedAt: Date.now(),
    });
  };

  return (
    <div className="space-y-4 pb-4 animate-fade-slide">
      {/* Notification Permission & Platform Reality */}
      <section className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[var(--cc-accent)]" />
            <h2 className="text-sm font-semibold text-[var(--cc-text)]">
              Smart Period Notifications
            </h2>
          </div>
          <input
            type="checkbox"
            checked={settings.periodReminders.enabled}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                periodReminders: {
                  ...settings.periodReminders,
                  enabled: e.target.checked,
                },
                updatedAt: Date.now(),
              })
            }
            className="h-4 w-4 accent-[var(--cc-accent)]"
            aria-label="Enable period notifications"
          />
        </div>

        <div className="rounded-2xl bg-[var(--cc-surface-2)] p-3 text-xs text-[var(--cc-muted)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-medium text-[var(--cc-text)]">Browser Permission:</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                permStatus.permission === 'granted'
                  ? 'bg-emerald-500/20 text-emerald-500'
                  : permStatus.permission === 'denied'
                    ? 'bg-red-500/20 text-red-500'
                    : 'bg-amber-500/20 text-amber-500'
              }`}
            >
              {permStatus.permission}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--cc-muted)]">
            {permStatus.platformNote}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {permStatus.permission !== 'granted' && permStatus.supported && (
              <button
                type="button"
                onClick={handleEnableNotifications}
                className="rounded-xl bg-[var(--cc-accent)] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Enable Notifications
              </button>
            )}
            <button
              type="button"
              onClick={handleTestNotification}
              className="rounded-xl border border-[var(--cc-border-strong)] bg-[var(--cc-surface)] px-3 py-1.5 text-xs font-medium text-[var(--cc-text)]"
            >
              Send Test Notification
            </button>
          </div>
          {testNotice && (
            <p className="text-[11px] font-medium text-[var(--cc-accent)]">
              {testNotice}
            </p>
          )}
        </div>

        <div className="space-y-2 pt-1">
          <p className="text-xs font-medium text-[var(--cc-muted)]">Remind me before period:</p>
          <div className="flex gap-2">
            {[1, 2, 3].map((d) => {
              const active = settings.periodReminders.daysBefore.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDayBefore(d)}
                  className={`flex-1 rounded-xl py-2 text-xs font-medium border transition ${
                    active
                      ? 'bg-[var(--cc-accent)] text-white border-[var(--cc-accent)]'
                      : 'bg-[var(--cc-surface)] text-[var(--cc-text)] border-[var(--cc-border-strong)]'
                  }`}
                >
                  {d} {d === 1 ? 'day' : 'days'} before
                </button>
              );
            })}
          </div>
          <label className="flex items-center justify-between pt-1 cursor-pointer">
            <span className="text-xs text-[var(--cc-text)]">
              Notify on estimated period start date
            </span>
            <input
              type="checkbox"
              checked={settings.periodReminders.onStartDate}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  periodReminders: {
                    ...settings.periodReminders,
                    onStartDate: e.target.checked,
                  },
                  updatedAt: Date.now(),
                })
              }
              className="h-4 w-4 accent-[var(--cc-accent)]"
            />
          </label>
          <label className="flex items-center justify-between pt-1 cursor-pointer">
            <span className="text-xs text-[var(--cc-text)]">
              Send daily soothing &amp; motivational quotes (Days 1–7)
            </span>
            <input
              type="checkbox"
              checked={settings.periodReminders.periodQuoteReminders}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  periodReminders: {
                    ...settings.periodReminders,
                    periodQuoteReminders: e.target.checked,
                  },
                  updatedAt: Date.now(),
                })
              }
              className="h-4 w-4 accent-[var(--cc-accent)]"
            />
          </label>
        </div>
      </section>

      {/* Water Drinking Reminders */}
      <section className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-[var(--cc-accent)]" />
            <h2 className="text-sm font-semibold text-[var(--cc-text)]">
              Water Drinking Reminders
            </h2>
          </div>
          <input
            type="checkbox"
            checked={settings.hydrationReminders.enabled}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                hydrationReminders: {
                  ...settings.hydrationReminders,
                  enabled: e.target.checked,
                },
                updatedAt: Date.now(),
              })
            }
            className="h-4 w-4 accent-[var(--cc-accent)]"
            aria-label="Enable hydration reminders"
          />
        </div>

        <div>
          <label className="block text-xs text-[var(--cc-muted)] mb-1.5">Interval</label>
          <div className="flex flex-wrap gap-1.5">
            {INTERVAL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    hydrationReminders: {
                      ...settings.hydrationReminders,
                      intervalMinutes: opt.value,
                    },
                    updatedAt: Date.now(),
                  })
                }
                className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition ${
                  settings.hydrationReminders.intervalMinutes === opt.value
                    ? 'bg-[var(--cc-accent)] text-white border-[var(--cc-accent)]'
                    : 'bg-[var(--cc-surface)] text-[var(--cc-text)] border-[var(--cc-border-strong)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs text-[var(--cc-muted)] mb-1">Start Time</label>
            <input
              type="time"
              value={settings.hydrationReminders.startTime}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  hydrationReminders: {
                    ...settings.hydrationReminders,
                    startTime: e.target.value,
                  },
                  updatedAt: Date.now(),
                })
              }
              className="w-full rounded-xl border border-[var(--cc-border-strong)] bg-[var(--cc-bg)] text-[var(--cc-text)] px-2.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--cc-muted)] mb-1">End Time</label>
            <input
              type="time"
              value={settings.hydrationReminders.endTime}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  hydrationReminders: {
                    ...settings.hydrationReminders,
                    endTime: e.target.value,
                  },
                  updatedAt: Date.now(),
                })
              }
              className="w-full rounded-xl border border-[var(--cc-border-strong)] bg-[var(--cc-bg)] text-[var(--cc-text)] px-2.5 py-2 text-xs"
            />
          </div>
        </div>

        <div className="pt-1 border-t border-[var(--cc-border)] space-y-2">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-xs text-[var(--cc-text)]">
              Quiet Hours / Sleep Schedule
            </span>
            <input
              type="checkbox"
              checked={settings.hydrationReminders.quietHoursEnabled}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  hydrationReminders: {
                    ...settings.hydrationReminders,
                    quietHoursEnabled: e.target.checked,
                  },
                  updatedAt: Date.now(),
                })
              }
              className="h-4 w-4 accent-[var(--cc-accent)]"
            />
          </label>
          {settings.hydrationReminders.quietHoursEnabled && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-[var(--cc-muted)] mb-1">
                  Sleep Start
                </label>
                <input
                  type="time"
                  value={settings.hydrationReminders.quietStart}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      hydrationReminders: {
                        ...settings.hydrationReminders,
                        quietStart: e.target.value,
                      },
                      updatedAt: Date.now(),
                    })
                  }
                  className="w-full rounded-xl border border-[var(--cc-border-strong)] bg-[var(--cc-bg)] text-[var(--cc-text)] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--cc-muted)] mb-1">
                  Wake Time
                </label>
                <input
                  type="time"
                  value={settings.hydrationReminders.quietEnd}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      hydrationReminders: {
                        ...settings.hydrationReminders,
                        quietEnd: e.target.value,
                      },
                      updatedAt: Date.now(),
                    })
                  }
                  className="w-full rounded-xl border border-[var(--cc-border-strong)] bg-[var(--cc-bg)] text-[var(--cc-text)] px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs text-[var(--cc-muted)] mb-1">
            Reminder Message
          </label>
          <input
            type="text"
            value={settings.hydrationReminders.customMessage}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                hydrationReminders: {
                  ...settings.hydrationReminders,
                  customMessage: e.target.value,
                },
                updatedAt: Date.now(),
              })
            }
            className="w-full rounded-xl border border-[var(--cc-border-strong)] bg-[var(--cc-bg)] text-[var(--cc-text)] px-3 py-2 text-xs"
          />
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {HYDRATION_MESSAGES.map((msg) => (
              <button
                key={msg}
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    hydrationReminders: {
                      ...settings.hydrationReminders,
                      customMessage: msg,
                    },
                    updatedAt: Date.now(),
                  })
                }
                className="rounded-lg bg-[var(--cc-surface-2)] px-2 py-1 text-[10px] text-[var(--cc-muted)] hover:text-[var(--cc-text)]"
              >
                {msg}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Appearance (Light / Dark / System), Cycle Defaults & Theme */}
      <section className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)] space-y-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[var(--cc-accent)]" />
          <h2 className="text-sm font-semibold text-[var(--cc-text)]">
            Appearance &amp; Cycle Defaults
          </h2>
        </div>

        <div>
          <label className="block text-xs text-[var(--cc-muted)] mb-1.5">Color Mode</label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'system', label: 'System', icon: Monitor },
              ] as Array<{ id: ColorMode; label: string; icon: typeof Sun }>
            ).map((mode) => {
              const Icon = mode.icon;
              const active = settings.colorMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, colorMode: mode.id, updatedAt: Date.now() })
                  }
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-medium border transition ${
                    active
                      ? 'border-[var(--cc-accent)] bg-[var(--cc-accent)] text-white'
                      : 'border-[var(--cc-border-strong)] bg-[var(--cc-surface)] text-[var(--cc-text)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs text-[var(--cc-muted)] mb-1.5">Theme Palette</label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'lavender', label: 'Crimson', dot: '#FF3B5C' },
                { id: 'peach', label: 'Amber', dot: '#FF8A4C' },
                { id: 'sage', label: 'Emerald', dot: '#4ADE80' },
              ] as Array<{ id: ThemePreference; label: string; dot: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  onUpdateSettings({ ...settings, theme: t.id, updatedAt: Date.now() })
                }
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-medium border ${
                  settings.theme === t.id
                    ? 'border-[var(--cc-accent)] bg-[var(--cc-surface-2)] text-[var(--cc-text)]'
                    : 'border-[var(--cc-border-strong)] bg-[var(--cc-surface)] text-[var(--cc-muted)]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: t.dot }}
                />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-xs text-[var(--cc-muted)] mb-1.5">
              Default Cycle (days)
            </label>
            <div className="flex items-center rounded-xl border border-[var(--cc-border-strong)] bg-[var(--cc-bg)] overflow-hidden">
              <button
                type="button"
                onClick={() => commitCycleLength(String(settings.averageCycleLength - 1))}
                className="px-3 py-2 text-sm font-bold text-[var(--cc-text)] hover:bg-[var(--cc-surface-2)] active:scale-95"
                aria-label="Decrease default cycle length"
              >
                −
              </button>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={cycleInput}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  setCycleInput(val);
                  const num = parseInt(val, 10);
                  if (!Number.isNaN(num) && num >= 15 && num <= 60) {
                    onUpdateSettings({
                      ...settings,
                      averageCycleLength: num,
                      updatedAt: Date.now(),
                    });
                  }
                }}
                onBlur={() => commitCycleLength(cycleInput)}
                className="w-full bg-transparent text-center text-sm font-semibold tabular-nums text-[var(--cc-text)] py-2 focus:outline-none"
                aria-label="Default Cycle (days)"
              />
              <button
                type="button"
                onClick={() => commitCycleLength(String(settings.averageCycleLength + 1))}
                className="px-3 py-2 text-sm font-bold text-[var(--cc-text)] hover:bg-[var(--cc-surface-2)] active:scale-95"
                aria-label="Increase default cycle length"
              >
                +
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--cc-muted)] mb-1.5">
              Default Period (days)
            </label>
            <div className="flex items-center rounded-xl border border-[var(--cc-border-strong)] bg-[var(--cc-bg)] overflow-hidden">
              <button
                type="button"
                onClick={() => commitPeriodDuration(String(settings.averagePeriodDuration - 1))}
                className="px-3 py-2 text-sm font-bold text-[var(--cc-text)] hover:bg-[var(--cc-surface-2)] active:scale-95"
                aria-label="Decrease default period duration"
              >
                −
              </button>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={periodInput}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  setPeriodInput(val);
                  const num = parseInt(val, 10);
                  if (!Number.isNaN(num) && num >= 1 && num <= 15) {
                    onUpdateSettings({
                      ...settings,
                      averagePeriodDuration: num,
                      updatedAt: Date.now(),
                    });
                  }
                }}
                onBlur={() => commitPeriodDuration(periodInput)}
                className="w-full bg-transparent text-center text-sm font-semibold tabular-nums text-[var(--cc-text)] py-2 focus:outline-none"
                aria-label="Default Period (days)"
              />
              <button
                type="button"
                onClick={() => commitPeriodDuration(String(settings.averagePeriodDuration + 1))}
                className="px-3 py-2 text-sm font-bold text-[var(--cc-text)] hover:bg-[var(--cc-surface-2)] active:scale-95"
                aria-label="Increase default period duration"
              >
                +
              </button>
            </div>
          </div>
        </div>
        <p className="text-[11px] text-[var(--cc-muted)]">
          Tap − / + or type your own cycle (15–60d) and period (1–15d) defaults. Once 2+ periods are logged, averages refine automatically from your history.
        </p>
      </section>

      {/* Privacy, Backup & Data Control */}
      <section className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)] space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[var(--cc-accent)]" />
          <h2 className="text-sm font-semibold text-[var(--cc-text)]">
            Privacy &amp; Data Control
          </h2>
        </div>

        <p className="text-xs text-[var(--cc-muted)] leading-relaxed">
          Your period history, daily symptoms, moods, and notes are stored{' '}
          <strong className="text-[var(--cc-text)]">100% locally in IndexedDB on this device</strong>. Red Light never
          automatically clears your records and never requires an account.
        </p>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportJSON}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--cc-border-strong)] bg-[var(--cc-surface-2)] py-2.5 text-xs font-semibold text-[var(--cc-text)]"
          >
            <Download className="w-3.5 h-3.5 text-[var(--cc-accent)]" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={onExportCSV}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--cc-border-strong)] bg-[var(--cc-surface-2)] py-2.5 text-xs font-semibold text-[var(--cc-text)]"
          >
            <Download className="w-3.5 h-3.5 text-[var(--cc-accent)]" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="pt-2 border-t border-[var(--cc-border)] space-y-2">
          {!confirmClearChat ? (
            <button
              type="button"
              onClick={() => setConfirmClearChat(true)}
              className="w-full rounded-xl border border-[var(--cc-border-strong)] py-2.5 text-xs font-medium text-[var(--cc-text)]"
            >
              Clear Red Light AI Chat History
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onClearChatHistory();
                  setConfirmClearChat(false);
                }}
                className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-semibold text-white"
              >
                Confirm Clear Chat
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearChat(false)}
                className="flex-1 rounded-xl bg-[var(--cc-surface-2)] py-2 text-xs font-medium text-[var(--cc-text)]"
              >
                Cancel
              </button>
            </div>
          )}

          {!confirmDeleteHistory ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteHistory(true)}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-red-500/10 border border-red-500/25 py-2.5 text-xs font-semibold text-red-500"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Period History ({periodCount})</span>
            </button>
          ) : (
            <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3 space-y-2">
              <div className="flex items-start gap-2 text-xs text-red-500">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Permanently delete all {periodCount} recorded period entries? This cannot
                  be undone. Consider exporting a JSON/CSV backup first.
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await onDeleteAllHistory();
                    setConfirmDeleteHistory(false);
                  }}
                  className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-semibold text-white"
                >
                  Yes, Delete Permanently
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteHistory(false)}
                  className="flex-1 rounded-xl bg-[var(--cc-surface)] border border-[var(--cc-border-strong)] py-2 text-xs font-medium text-[var(--cc-text)]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* PWA Installation & App Info */}
      <section className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)] space-y-2.5">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-[var(--cc-accent)]" />
          <h2 className="text-sm font-semibold text-[var(--cc-text)]">
            Install App (PWA) &amp; Info
          </h2>
        </div>

        {canInstallPWA && (
          <button
            type="button"
            onClick={onInstallPWA}
            className="w-full rounded-xl bg-[var(--cc-accent)] py-2.5 text-xs font-semibold text-white"
          >
            Add Red Light to Home Screen
          </button>
        )}

        <div className="rounded-2xl bg-[var(--cc-surface-2)] p-3 text-[11px] text-[var(--cc-muted)] space-y-1.5">
          <p>
            <strong className="text-[var(--cc-text)]">Android (Chrome):</strong> Tap the browser menu (⋮) →{' '}
            <em>Install app</em> or <em>Add to Home screen</em>.
          </p>
          <p>
            <strong className="text-[var(--cc-text)]">Android APK (Capacitor):</strong> IndexedDB works persistently inside Android WebView across app restarts. Pair with <code>@capacitor/local-notifications</code> for background OS-level notifications when the app is closed.
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-[var(--cc-faint)] pt-1">
          <Info className="w-3.5 h-3.5" />
          <span>Red Light v1.0.0 • Offline-first Mobile App • IndexedDB</span>
        </div>
      </section>
    </div>
  );
};

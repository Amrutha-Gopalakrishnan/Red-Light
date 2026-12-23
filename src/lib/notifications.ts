import type {
  CycleSummary,
  HydrationReminderSettings,
  UserSettings,
} from '../types/cycle';
import { addDaysISO, getTodayISO } from './dateUtils';
import { getNotificationLog, saveNotificationLog } from './db';

export interface NotificationCapabilities {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  hasServiceWorker: boolean;
  isStandalone: boolean;
  isIOS: boolean;
  canScheduleBackgroundPush: boolean;
  platformNote: string;
}

export function getNotificationCapabilities(): NotificationCapabilities {
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const permission: NotificationPermission | 'unsupported' = supported
    ? Notification.permission
    : 'unsupported';
  const hasServiceWorker =
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true);

  let platformNote =
    'Local notifications fire immediately while Red Light is open. For Instagram/WhatsApp-style background push when the phone is locked, wrap as an Android APK with Capacitor Local Notifications (no server needed) or connect a Web Push server.';

  if (!supported) {
    platformNote =
      isIOS && !isStandalone
        ? 'On iPhone/iPad, notifications require iOS 16.4+ AND installing Red Light to your Home Screen (Share -> Add to Home Screen) first.'
        : 'This browser does not support Web Notifications.';
  } else if (permission === 'denied') {
    platformNote =
      'Notifications are blocked in your browser/device settings. Enable them for Red Light in site settings to receive reminders.';
  } else if (isIOS && isStandalone) {
    platformNote =
      'Installed iOS Home Screen app detected. Local reminders work while the app is open; background delivery when closed requires a Web Push backend.';
  }

  return {
    supported,
    permission,
    hasServiceWorker,
    isStandalone,
    isIOS,
    canScheduleBackgroundPush: false, // No server-side Web Push backend configured
    platformNote,
  };
}

export async function requestNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  const result = await Notification.requestPermission();
  return result;
}

export async function sendLocalNotification(
  title: string,
  body: string,
  tag = 'cyclecare-reminder'
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          tag,
          icon: '/icons/icon-192.png',
          badge: '/icons/icon-192.png',
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      tag,
      icon: '/icons/icon-192.png',
    });
    return true;
  } catch {
    return false;
  }
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function isTimeInRange(
  currentMinutes: number,
  startMinutes: number,
  endMinutes: number
): boolean {
  if (startMinutes <= endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
  }
  // Overnight range, e.g., 22:00 -> 07:30
  return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
}

export function isHydrationAllowedNow(
  hydration: HydrationReminderSettings,
  now: Date = new Date()
): boolean {
  if (!hydration.enabled) return false;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const start = parseTimeToMinutes(hydration.startTime);
  const end = parseTimeToMinutes(hydration.endTime);

  if (!isTimeInRange(currentMinutes, start, end)) {
    return false;
  }

  if (hydration.quietHoursEnabled) {
    const qStart = parseTimeToMinutes(hydration.quietStart);
    const qEnd = parseTimeToMinutes(hydration.quietEnd);
    if (isTimeInRange(currentMinutes, qStart, qEnd)) {
      return false;
    }
  }

  return true;
}

export interface DuePeriodReminder {
  key: string;
  title: string;
  body: string;
  scheduledDate: string;
}

export function getDuePeriodReminders(
  summary: CycleSummary,
  settings: UserSettings,
  todayISO: string = getTodayISO()
): DuePeriodReminder[] {
  if (
    !settings.periodReminders.enabled ||
    !summary.hasData ||
    !summary.predictedNextPeriodDate
  ) {
    return [];
  }

  const predicted = summary.predictedNextPeriodDate;
  const reminders: DuePeriodReminder[] = [];

  for (const daysBefore of settings.periodReminders.daysBefore) {
    const triggerDate = addDaysISO(predicted, -daysBefore);
    if (triggerDate === todayISO) {
      const body =
        daysBefore === 1
          ? 'Your period is expected tomorrow. Take care of yourself!'
          : `Your next cycle is approaching in ${daysBefore} days. Stay prepared!`;
      reminders.push({
        key: `period:${predicted}:before-${daysBefore}`,
        title: 'Red Light Period Reminder',
        body,
        scheduledDate: triggerDate,
      });
    }
  }

  if (settings.periodReminders.onStartDate && predicted === todayISO) {
    reminders.push({
      key: `period:${predicted}:start`,
      title: 'Red Light Period Reminder',
      body: "Your estimated period date is today. Don't forget to update your tracker.",
      scheduledDate: predicted,
    });
  }

  return reminders;
}

export const PERIOD_DAY_QUOTES: Record<number, { title: string; quote: string }> = {
  1: {
    title: 'Day 1 • Gentle Rest',
    quote: 'Slow down today. Your body is doing quiet, powerful work—warmth, water, and rest are enough.',
  },
  2: {
    title: 'Day 2 • Soft Strength',
    quote: 'You do not have to push at 100% today. Breathe deeply, unclench your shoulders, and be kind to yourself.',
  },
  3: {
    title: 'Day 3 • Steady Light',
    quote: 'Every wave passes. Nourish yourself with something warm and give yourself permission to move at your own pace.',
  },
  4: {
    title: 'Day 4 • Quiet Renewal',
    quote: 'You are resilient even on low-energy days. One small comforting step at a time is more than enough.',
  },
  5: {
    title: 'Day 5 • Turning Tide',
    quote: 'Lighter days are ahead. Keep hydrating and celebrate how well you listened to your body this week.',
  },
  6: {
    title: 'Day 6 • Fresh Momentum',
    quote: 'Energy is returning gently. Carry the calm you practiced this week into the days ahead.',
  },
  7: {
    title: 'Day 7 • Bright Horizon',
    quote: 'A new cycle chapter begins—step forward feeling grounded, cared for, and strong.',
  },
};

export function getPeriodDayQuote(
  cycleDay: number | null
): { day: number; title: string; quote: string } | null {
  if (!cycleDay || cycleDay < 1 || cycleDay > 7) return null;
  const entry = PERIOD_DAY_QUOTES[cycleDay];
  if (!entry) return null;
  return { day: cycleDay, ...entry };
}

export async function checkAndSendPeriodQuoteNotification(
  summary: CycleSummary,
  settings: UserSettings,
  todayISO: string = getTodayISO()
): Promise<boolean> {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return false;
  }
  if (
    !settings.periodReminders.enabled ||
    !settings.periodReminders.periodQuoteReminders ||
    !summary.hasData ||
    !summary.currentCycleDay ||
    summary.currentCycleDay < 1 ||
    summary.currentCycleDay > 7
  ) {
    return false;
  }

  const quoteInfo = getPeriodDayQuote(summary.currentCycleDay);
  if (!quoteInfo) return false;

  const key = `period-quote:${todayISO}:day-${quoteInfo.day}`;
  const alreadySent = await getNotificationLog(key);
  if (alreadySent) return false;

  const ok = await sendLocalNotification(
    `Red Light • ${quoteInfo.title}`,
    quoteInfo.quote,
    key
  );
  if (ok) {
    await saveNotificationLog({
      key,
      sentAt: Date.now(),
      type: 'period',
    });
  }
  return ok;
}

export async function checkAndSendDuePeriodReminders(
  summary: CycleSummary,
  settings: UserSettings,
  todayISO: string = getTodayISO()
): Promise<DuePeriodReminder[]> {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return [];
  }

  const due = getDuePeriodReminders(summary, settings, todayISO);
  const sent: DuePeriodReminder[] = [];

  for (const item of due) {
    const alreadySent = await getNotificationLog(item.key);
    if (!alreadySent) {
      const ok = await sendLocalNotification(item.title, item.body, item.key);
      if (ok) {
        await saveNotificationLog({
          key: item.key,
          sentAt: Date.now(),
          type: 'period',
        });
        sent.push(item);
      }
    }
  }

  return sent;
}

export async function checkAndSendHydrationReminder(
  settings: UserSettings,
  now: Date = new Date()
): Promise<boolean> {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return false;
  }
  if (!isHydrationAllowedNow(settings.hydrationReminders, now)) {
    return false;
  }

  const intervalMs = settings.hydrationReminders.intervalMinutes * 60 * 1000;
  const lastLog = await getNotificationLog('hydration:lastSent');
  const nowMs = now.getTime();

  if (lastLog && nowMs - lastLog.sentAt < intervalMs) {
    return false;
  }

  const body =
    settings.hydrationReminders.customMessage.trim() ||
    'Time to hydrate! Drink some water.';
  const ok = await sendLocalNotification(
    'Red Light Hydration',
    body,
    'redlight-hydration'
  );
  if (ok) {
    await saveNotificationLog({
      key: 'hydration:lastSent',
      sentAt: nowMs,
      type: 'hydration',
    });
  }
  return ok;
}

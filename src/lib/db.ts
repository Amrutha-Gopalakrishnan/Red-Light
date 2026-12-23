import type {
  ChatMessage,
  DailyLog,
  NotificationLogEntry,
  PeriodEntry,
  UserSettings,
} from '../types/cycle';

const DB_NAME = 'cyclecare-db';
const DB_VERSION = 1;

export const DEFAULT_SETTINGS: UserSettings = {
  id: 'user-settings',
  averageCycleLength: 28,
  averagePeriodDuration: 5,
  theme: 'lavender',
  colorMode: 'dark',
  periodReminders: {
    enabled: true,
    daysBefore: [1, 3],
    onStartDate: true,
    periodQuoteReminders: true,
  },
  hydrationReminders: {
    enabled: false,
    intervalMinutes: 60,
    startTime: '08:00',
    endTime: '21:00',
    quietHoursEnabled: true,
    quietStart: '22:00',
    quietEnd: '07:30',
    customMessage: 'Time to hydrate! Drink some water.',
  },
  aiPersonalizationAllowed: false,
  aiEndpointUrl: '',
  updatedAt: Date.now(),
};

let dbPromise: Promise<IDBDatabase> | null = null;

export function resetDBConnection(): void {
  dbPromise = null;
}

export function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('periods')) {
        const store = db.createObjectStore('periods', { keyPath: 'id' });
        store.createIndex('startDate', 'startDate', { unique: false });
      }
      if (!db.objectStoreNames.contains('dailyLogs')) {
        db.createObjectStore('dailyLogs', { keyPath: 'date' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('chatMessages')) {
        const chatStore = db.createObjectStore('chatMessages', { keyPath: 'id' });
        chatStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
      if (!db.objectStoreNames.contains('notificationLog')) {
        db.createObjectStore('notificationLog', { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error(`IndexedDB error in ${storeName}`));
      })
  );
}

// --- Periods ---

export async function getAllPeriods(): Promise<PeriodEntry[]> {
  return runTx('periods', 'readonly', (s) => s.getAll());
}

export async function savePeriod(entry: PeriodEntry): Promise<void> {
  await runTx('periods', 'readwrite', (s) => s.put(entry));
}

export async function deletePeriod(id: string): Promise<void> {
  await runTx('periods', 'readwrite', (s) => s.delete(id));
}

export async function clearAllPeriods(): Promise<void> {
  await runTx('periods', 'readwrite', (s) => s.clear());
}

// --- Daily Logs ---

export async function getAllDailyLogs(): Promise<DailyLog[]> {
  return runTx('dailyLogs', 'readonly', (s) => s.getAll());
}

export async function saveDailyLog(log: DailyLog): Promise<void> {
  await runTx('dailyLogs', 'readwrite', (s) => s.put(log));
}

export async function clearAllDailyLogs(): Promise<void> {
  await runTx('dailyLogs', 'readwrite', (s) => s.clear());
}

// --- Settings ---

export async function getSettings(): Promise<UserSettings> {
  const existing = await runTx<UserSettings | undefined>('settings', 'readonly', (s) =>
    s.get('user-settings')
  );
  if (!existing) {
    return { ...DEFAULT_SETTINGS, updatedAt: Date.now() };
  }
  return {
    ...DEFAULT_SETTINGS,
    ...existing,
    periodReminders: {
      ...DEFAULT_SETTINGS.periodReminders,
      ...(existing.periodReminders ?? {}),
    },
    hydrationReminders: {
      ...DEFAULT_SETTINGS.hydrationReminders,
      ...(existing.hydrationReminders ?? {}),
    },
  };
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  await runTx('settings', 'readwrite', (s) => s.put({ ...settings, id: 'user-settings' }));
}

// --- Chat Messages ---

export async function getChatMessages(): Promise<ChatMessage[]> {
  const list = await runTx<ChatMessage[]>('chatMessages', 'readonly', (s) => s.getAll());
  return list.sort((a, b) => a.timestamp - b.timestamp);
}

export async function saveChatMessage(msg: ChatMessage): Promise<void> {
  await runTx('chatMessages', 'readwrite', (s) => s.put(msg));
}

export async function clearChatMessages(): Promise<void> {
  await runTx('chatMessages', 'readwrite', (s) => s.clear());
}

// --- Notification Log ---

export async function getNotificationLog(key: string): Promise<NotificationLogEntry | undefined> {
  return runTx('notificationLog', 'readonly', (s) => s.get(key));
}

export async function saveNotificationLog(entry: NotificationLogEntry): Promise<void> {
  await runTx('notificationLog', 'readwrite', (s) => s.put(entry));
}

// --- Export Helpers ---

export function exportHistoryAsJSON(
  periods: PeriodEntry[],
  dailyLogs: DailyLog[]
): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'Red Light',
      version: 1,
      periods,
      dailyLogs,
    },
    null,
    2
  );
}

function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportPeriodsAsCSV(periods: PeriodEntry[]): string {
  const headers = ['id', 'startDate', 'endDate', 'isMissedOrIrregular', 'note'];
  const rows = periods.map((p) =>
    [
      p.id,
      p.startDate,
      p.endDate ?? '',
      p.isMissedOrIrregular ? 'true' : 'false',
      p.note ?? '',
    ]
      .map(escapeCSV)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

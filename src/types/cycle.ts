export type SymptomType =
  | 'Cramps'
  | 'Headache'
  | 'Bloating'
  | 'Fatigue'
  | 'Mood changes'
  | 'Acne'
  | 'Breast tenderness'
  | 'Back pain';

export type SymptomSeverity = 'mild' | 'moderate' | 'severe';

export interface SymptomEntry {
  name: SymptomType;
  severity: SymptomSeverity;
}

export type MoodType =
  | 'Happy'
  | 'Normal'
  | 'Sad'
  | 'Irritated'
  | 'Anxious'
  | 'Tired';

export type FlowLevel = 'spotting' | 'light' | 'medium' | 'heavy';

export interface PeriodEntry {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  isMissedOrIrregular?: boolean;
  note?: string;
  createdAt: number;
  updatedAt: number;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  symptoms: SymptomEntry[];
  mood?: MoodType;
  notes?: string;
  flow?: FlowLevel;
  waterGlasses?: number;
  updatedAt: number;
}

export type HydrationInterval = 30 | 45 | 60 | 90 | 120;

export type ThemePreference = 'lavender' | 'peach' | 'sage';

export type ColorMode = 'light' | 'dark' | 'system';

export interface PeriodReminderSettings {
  enabled: boolean;
  daysBefore: number[]; // subset of [1, 2, 3]
  onStartDate: boolean;
  periodQuoteReminders: boolean;
}

export interface HydrationReminderSettings {
  enabled: boolean;
  intervalMinutes: HydrationInterval;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  quietHoursEnabled: boolean;
  quietStart: string; // HH:mm
  quietEnd: string; // HH:mm
  customMessage: string;
}

export interface UserSettings {
  id: 'user-settings';
  averageCycleLength: number;
  averagePeriodDuration: number;
  theme: ThemePreference;
  colorMode: ColorMode;
  periodReminders: PeriodReminderSettings;
  hydrationReminders: HydrationReminderSettings;
  aiPersonalizationAllowed: boolean;
  aiEndpointUrl: string;
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isSafetyAlert?: boolean;
}

export interface NotificationLogEntry {
  key: string;
  sentAt: number;
  type: 'period' | 'hydration';
}

export type CyclePhase = 'Menstrual' | 'Follicular' | 'Ovulation' | 'Luteal';

export interface CycleSummary {
  hasData: boolean;
  currentCycleDay: number | null;
  daysUntilNextPeriod: number | null;
  predictedNextPeriodDate: string | null;
  lastPeriodStartDate: string | null;
  lastPeriodEndDate: string | null;
  averageCycleLength: number;
  averagePeriodDuration: number;
  currentPhase: CyclePhase | null;
  phaseProgress: number; // 0 to 1
  isPeriodActiveToday: boolean;
  isLate: boolean;
  daysLate: number;
  ovulationDate: string | null;
  fertileWindowStart: string | null;
  fertileWindowEnd: string | null;
  totalTrackedCycles: number;
  irregularCount: number;
}

export const SYMPTOM_OPTIONS: SymptomType[] = [
  'Cramps',
  'Headache',
  'Bloating',
  'Fatigue',
  'Mood changes',
  'Acne',
  'Breast tenderness',
  'Back pain',
];

export const MOOD_OPTIONS: MoodType[] = [
  'Happy',
  'Normal',
  'Sad',
  'Irritated',
  'Anxious',
  'Tired',
];

export const HYDRATION_MESSAGES = [
  'Time to hydrate! Drink some water.',
  'Small reminder: Stay hydrated.',
  'Take a break and drink some water.',
];

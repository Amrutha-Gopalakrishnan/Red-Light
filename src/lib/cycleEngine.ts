import type { CyclePhase, CycleSummary, PeriodEntry, UserSettings } from '../types/cycle';
import { addDaysISO, diffDaysISO, getTodayISO } from './dateUtils';

export function sortPeriodsDesc(periods: PeriodEntry[]): PeriodEntry[] {
  return [...periods].sort((a, b) => b.startDate.localeCompare(a.startDate));
}

export function sortPeriodsAsc(periods: PeriodEntry[]): PeriodEntry[] {
  return [...periods].sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export function calculateAveragePeriodDuration(
  periods: PeriodEntry[],
  fallbackDuration: number
): number {
  const durations = periods
    .filter((p) => !p.isMissedOrIrregular && p.endDate)
    .map((p) => diffDaysISO(p.startDate, p.endDate!) + 1)
    .filter((d) => d >= 1 && d <= 15);

  if (durations.length === 0) {
    return Math.max(1, Math.min(15, fallbackDuration));
  }
  const sum = durations.reduce((acc, d) => acc + d, 0);
  return Math.round(sum / durations.length);
}

export function calculateAverageCycleLength(
  periods: PeriodEntry[],
  fallbackLength: number
): number {
  const regular = sortPeriodsAsc(periods.filter((p) => !p.isMissedOrIrregular));
  if (regular.length < 2) {
    return Math.max(18, Math.min(45, fallbackLength));
  }

  const intervals: number[] = [];
  for (let i = 1; i < regular.length; i++) {
    const gap = diffDaysISO(regular[i - 1].startDate, regular[i].startDate);
    if (gap >= 15 && gap <= 60) {
      intervals.push(gap);
    }
  }

  if (intervals.length === 0) {
    return Math.max(18, Math.min(45, fallbackLength));
  }
  const sum = intervals.reduce((acc, g) => acc + g, 0);
  return Math.round(sum / intervals.length);
}

export function getCycleSummary(
  periods: PeriodEntry[],
  settings: UserSettings,
  todayISO: string = getTodayISO()
): CycleSummary {
  const sortedDesc = sortPeriodsDesc(periods);
  const regularDesc = sortedDesc.filter((p) => !p.isMissedOrIrregular);
  const irregularCount = sortedDesc.filter((p) => p.isMissedOrIrregular).length;

  const averagePeriodDuration = calculateAveragePeriodDuration(
    sortedDesc,
    settings.averagePeriodDuration
  );
  const averageCycleLength = calculateAverageCycleLength(
    sortedDesc,
    settings.averageCycleLength
  );

  if (regularDesc.length === 0) {
    return {
      hasData: false,
      currentCycleDay: null,
      daysUntilNextPeriod: null,
      predictedNextPeriodDate: null,
      lastPeriodStartDate: null,
      lastPeriodEndDate: null,
      averageCycleLength,
      averagePeriodDuration,
      currentPhase: null,
      phaseProgress: 0,
      isPeriodActiveToday: false,
      isLate: false,
      daysLate: 0,
      ovulationDate: null,
      fertileWindowStart: null,
      fertileWindowEnd: null,
      totalTrackedCycles: 0,
      irregularCount,
    };
  }

  // Find the most recent period that has started on or before today (or latest overall)
  const pastOrCurrent = regularDesc.filter((p) => p.startDate <= todayISO);
  const latest = pastOrCurrent[0] ?? regularDesc[0];

  const currentCycleDay = diffDaysISO(latest.startDate, todayISO) + 1;
  const predictedNextPeriodDate = addDaysISO(latest.startDate, averageCycleLength);
  const daysUntilNextPeriod = diffDaysISO(todayISO, predictedNextPeriodDate);

  const isLate = daysUntilNextPeriod < 0;
  const daysLate = isLate ? Math.abs(daysUntilNextPeriod) : 0;

  const activeEndDate =
    latest.endDate ?? addDaysISO(latest.startDate, averagePeriodDuration - 1);
  const isPeriodActiveToday =
    todayISO >= latest.startDate &&
    (latest.endDate
      ? todayISO <= latest.endDate
      : todayISO <= activeEndDate);

  const ovulationOffset = Math.max(averagePeriodDuration + 2, averageCycleLength - 14);
  const ovulationDate = addDaysISO(latest.startDate, ovulationOffset);
  const fertileWindowStart = addDaysISO(ovulationDate, -3);
  const fertileWindowEnd = addDaysISO(ovulationDate, 1);

  let currentPhase: CyclePhase = 'Follicular';
  if (isPeriodActiveToday || (currentCycleDay >= 1 && currentCycleDay <= averagePeriodDuration)) {
    currentPhase = 'Menstrual';
  } else if (todayISO >= addDaysISO(ovulationDate, -1) && todayISO <= addDaysISO(ovulationDate, 1)) {
    currentPhase = 'Ovulation';
  } else if (todayISO > addDaysISO(ovulationDate, 1)) {
    currentPhase = 'Luteal';
  } else {
    currentPhase = 'Follicular';
  }

  const rawProgress = Math.max(0, Math.min(1, currentCycleDay / averageCycleLength));

  return {
    hasData: true,
    currentCycleDay: currentCycleDay >= 1 ? currentCycleDay : 1,
    daysUntilNextPeriod,
    predictedNextPeriodDate,
    lastPeriodStartDate: latest.startDate,
    lastPeriodEndDate: latest.endDate ?? null,
    averageCycleLength,
    averagePeriodDuration,
    currentPhase,
    phaseProgress: rawProgress,
    isPeriodActiveToday,
    isLate,
    daysLate,
    ovulationDate,
    fertileWindowStart,
    fertileWindowEnd,
    totalTrackedCycles: regularDesc.length,
    irregularCount,
  };
}

export type CalendarDayStatus =
  | 'period'
  | 'predicted-period'
  | 'ovulation'
  | 'fertile'
  | 'irregular'
  | 'none';

export function buildCalendarStatusMap(
  periods: PeriodEntry[],
  summary: CycleSummary,
  todayISO: string = getTodayISO()
): Map<string, CalendarDayStatus> {
  const map = new Map<string, CalendarDayStatus>();

  // 1. Predicted future periods & ovulation windows (next 3 cycles)
  if (summary.hasData && summary.predictedNextPeriodDate) {
    for (let cycle = 0; cycle < 3; cycle++) {
      const cycleStart = addDaysISO(
        summary.predictedNextPeriodDate,
        cycle * summary.averageCycleLength
      );
      for (let d = 0; d < summary.averagePeriodDuration; d++) {
        const dayISO = addDaysISO(cycleStart, d);
        if (dayISO >= todayISO) {
          map.set(dayISO, 'predicted-period');
        }
      }

      // Ovulation for current cycle and upcoming cycles
      const baseStart =
        cycle === 0 && summary.lastPeriodStartDate
          ? summary.lastPeriodStartDate
          : addDaysISO(cycleStart, -summary.averageCycleLength);
      const ovOffset = Math.max(
        summary.averagePeriodDuration + 2,
        summary.averageCycleLength - 14
      );
      const ovDate = addDaysISO(baseStart, ovOffset);
      for (let f = -3; f <= 1; f++) {
        const fISO = addDaysISO(ovDate, f);
        if (!map.has(fISO)) {
          map.set(fISO, f === 0 ? 'ovulation' : 'fertile');
        }
      }
    }
  }

  // 2. Irregular / missed markers
  for (const p of periods) {
    if (p.isMissedOrIrregular) {
      map.set(p.startDate, 'irregular');
    }
  }

  // 3. Actual logged period days (highest priority)
  for (const p of periods) {
    if (p.isMissedOrIrregular) continue;
    const end = p.endDate ?? addDaysISO(p.startDate, summary.averagePeriodDuration - 1);
    const totalDays = Math.min(15, Math.max(1, diffDaysISO(p.startDate, end) + 1));
    for (let d = 0; d < totalDays; d++) {
      const dayISO = addDaysISO(p.startDate, d);
      // If no explicit endDate, only project up to today or full duration if recent
      map.set(dayISO, 'period');
    }
  }

  return map;
}

export function getCycleHistoryIntervals(periods: PeriodEntry[]): Array<{
  id: string;
  startDate: string;
  endDate?: string;
  durationDays: number | null;
  cycleLengthDays: number | null;
  isMissedOrIrregular: boolean;
  note?: string;
}> {
  const asc = sortPeriodsAsc(periods);
  const regularIndices = asc
    .map((p, idx) => (!p.isMissedOrIrregular ? idx : -1))
    .filter((idx) => idx !== -1);

  const cycleLengthById = new Map<string, number>();
  for (let i = 1; i < regularIndices.length; i++) {
    const prev = asc[regularIndices[i - 1]];
    const curr = asc[regularIndices[i]];
    cycleLengthById.set(curr.id, diffDaysISO(prev.startDate, curr.startDate));
  }

  return [...asc]
    .reverse()
    .map((p) => ({
      id: p.id,
      startDate: p.startDate,
      endDate: p.endDate,
      durationDays: p.endDate ? diffDaysISO(p.startDate, p.endDate) + 1 : null,
      cycleLengthDays: cycleLengthById.get(p.id) ?? null,
      isMissedOrIrregular: Boolean(p.isMissedOrIrregular),
      note: p.note,
    }));
}

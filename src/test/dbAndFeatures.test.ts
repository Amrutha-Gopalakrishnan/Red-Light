import { describe, it, expect, beforeEach } from 'vitest';
import {
  DEFAULT_SETTINGS,
  clearAllPeriods,
  exportHistoryAsJSON,
  exportPeriodsAsCSV,
  getAllPeriods,
  resetDBConnection,
  savePeriod,
} from '../lib/db';
import { getCycleSummary } from '../lib/cycleEngine';
import {
  getDuePeriodReminders,
  getPeriodDayQuote,
  isHydrationAllowedNow,
} from '../lib/notifications';
import { askCycleCareAI } from '../lib/cycleCareAI';
import type { PeriodEntry } from '../types/cycle';

describe('IndexedDB persistence, notifications, and CycleCare AI', () => {
  beforeEach(async () => {
    resetDBConnection();
    await clearAllPeriods();
  });

  it('persists period records in IndexedDB across connection resets and exports JSON/CSV', async () => {
    const entry: PeriodEntry = {
      id: 'p-test-1',
      startDate: '2026-12-01',
      endDate: '2026-12-05',
      note: 'Normal flow',
      createdAt: 1000,
      updatedAt: 1000,
    };
    await savePeriod(entry);

    // Simulate browser refresh / app restart by resetting cached DB handle
    resetDBConnection();
    const loaded = await getAllPeriods();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].startDate).toBe('2026-12-01');
    expect(loaded[0].note).toBe('Normal flow');

    const json = JSON.parse(exportHistoryAsJSON(loaded, []));
    expect(json.periods).toHaveLength(1);
    expect(json.app).toBe('Red Light');

    const csv = exportPeriodsAsCSV(loaded);
    expect(csv).toContain('2026-12-01,2026-12-05,false,Normal flow');
  });

  it('schedules period reminders based on latest cycle prediction', () => {
    const periods: PeriodEntry[] = [
      {
        id: 'p1',
        startDate: '2026-11-28',
        endDate: '2026-12-02',
        createdAt: 1,
        updatedAt: 1,
      },
    ];
    const summary = getCycleSummary(periods, DEFAULT_SETTINGS, '2026-12-25');
    // Predicted next period: 2026-12-26 => 1 day before is 2026-12-25
    expect(summary.predictedNextPeriodDate).toBe('2026-12-26');
    const due = getDuePeriodReminders(summary, DEFAULT_SETTINGS, '2026-12-25');
    expect(due).toHaveLength(1);
    expect(due[0].body).toContain('expected tomorrow');
  });

  it('respects hydration active window and overnight quiet hours', () => {
    const hydration = {
      ...DEFAULT_SETTINGS.hydrationReminders,
      enabled: true,
      startTime: '08:00',
      endTime: '23:00',
      quietHoursEnabled: true,
      quietStart: '22:00',
      quietEnd: '07:30',
    };

    expect(isHydrationAllowedNow(hydration, new Date(2026, 11, 23, 14, 0))).toBe(true);
    expect(isHydrationAllowedNow(hydration, new Date(2026, 11, 23, 22, 30))).toBe(false);
    expect(isHydrationAllowedNow(hydration, new Date(2026, 11, 23, 6, 0))).toBe(false);
  });

  it('provides soothing quotes for days 1-7 of a period and none outside', () => {
    expect(getPeriodDayQuote(1)?.title).toContain('Day 1');
    expect(getPeriodDayQuote(7)?.title).toContain('Day 7');
    expect(getPeriodDayQuote(8)).toBeNull();
  });

  it('CycleCare AI provides wellness guidance offline and flags red-flag symptoms', async () => {
    const summary = getCycleSummary([], DEFAULT_SETTINGS, '2026-12-23');
    const crampsRes = await askCycleCareAI(
      'How can I reduce period cramps?',
      summary,
      [],
      DEFAULT_SETTINGS
    );
    expect(crampsRes.isSafetyAlert).toBe(false);
    expect(crampsRes.content.toLowerCase()).toContain('heating pad');

    const redFlagRes = await askCycleCareAI(
      'I am having severe unbearable pain and fainting with fever',
      summary,
      [],
      DEFAULT_SETTINGS
    );
    expect(redFlagRes.isSafetyAlert).toBe(true);
    expect(redFlagRes.content.toLowerCase()).toContain('medical attention');
  });
});

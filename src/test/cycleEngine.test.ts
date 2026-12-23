import { describe, it, expect } from 'vitest';
import {
  buildCalendarStatusMap,
  calculateAverageCycleLength,
  calculateAveragePeriodDuration,
  getCycleSummary,
} from '../lib/cycleEngine';
import { DEFAULT_SETTINGS } from '../lib/db';
import type { PeriodEntry } from '../types/cycle';

describe('cycleEngine', () => {
  const samplePeriods: PeriodEntry[] = [
    {
      id: 'p1',
      startDate: '2026-10-01',
      endDate: '2026-10-05',
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: 'p2',
      startDate: '2026-10-29',
      endDate: '2026-11-02',
      createdAt: 2,
      updatedAt: 2,
    },
    {
      id: 'p3',
      startDate: '2026-11-27',
      endDate: '2026-12-01',
      createdAt: 3,
      updatedAt: 3,
    },
  ];

  it('calculates average period duration and cycle length from historical entries', () => {
    expect(calculateAveragePeriodDuration(samplePeriods, 5)).toBe(5);
    // Oct 1 -> Oct 29 = 28d; Oct 29 -> Nov 27 = 29d => avg 29d
    expect(calculateAverageCycleLength(samplePeriods, 28)).toBe(29);
  });

  it('ignores missed/irregular entries when computing regular averages', () => {
    const withIrregular: PeriodEntry[] = [
      ...samplePeriods,
      {
        id: 'p-irr',
        startDate: '2026-12-10',
        isMissedOrIrregular: true,
        createdAt: 4,
        updatedAt: 4,
      },
    ];
    expect(calculateAverageCycleLength(withIrregular, 28)).toBe(29);
    const summary = getCycleSummary(withIrregular, DEFAULT_SETTINGS, '2026-12-15');
    expect(summary.irregularCount).toBe(1);
    expect(summary.totalTrackedCycles).toBe(3);
  });

  it('updates predictions and cycle phase when dates are edited', () => {
    const summary = getCycleSummary(samplePeriods, DEFAULT_SETTINGS, '2026-12-15');
    expect(summary.hasData).toBe(true);
    expect(summary.currentCycleDay).toBe(19);
    expect(summary.predictedNextPeriodDate).toBe('2026-12-26');
    expect(summary.daysUntilNextPeriod).toBe(11);
    expect(summary.currentPhase).toBe('Luteal');

    // Edit latest period start date forward by 3 days
    const edited = samplePeriods.map((p) =>
      p.id === 'p3' ? { ...p, startDate: '2026-11-30', endDate: '2026-12-04' } : p
    );
    const updatedSummary = getCycleSummary(edited, DEFAULT_SETTINGS, '2026-12-15');
    expect(updatedSummary.currentCycleDay).toBe(16);
    expect(updatedSummary.predictedNextPeriodDate).toBe('2026-12-30');
  });

  it('distinguishes period, predicted period, and ovulation in calendar map', () => {
    const summary = getCycleSummary(samplePeriods, DEFAULT_SETTINGS, '2026-12-15');
    const map = buildCalendarStatusMap(samplePeriods, summary, '2026-12-15');

    expect(map.get('2026-11-27')).toBe('period');
    expect(map.get('2026-12-26')).toBe('predicted-period');
    expect(map.get(summary.ovulationDate!)).toBe('ovulation');
  });
});

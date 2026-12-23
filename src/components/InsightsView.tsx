import React, { useMemo } from 'react';
import { BarChart3, Activity, Smile, CalendarCheck } from 'lucide-react';
import type { CycleSummary, DailyLog, PeriodEntry } from '../types/cycle';
import { getCycleHistoryIntervals } from '../lib/cycleEngine';
import { formatShortDate } from '../lib/dateUtils';

interface InsightsViewProps {
  periods: PeriodEntry[];
  dailyLogs: DailyLog[];
  summary: CycleSummary;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  periods,
  dailyLogs,
  summary,
}) => {
  const cycleBars = useMemo(() => {
    return getCycleHistoryIntervals(periods)
      .filter((r) => !r.isMissedOrIrregular && r.cycleLengthDays !== null)
      .slice(0, 6)
      .reverse();
  }, [periods]);

  const topSymptoms = useMemo(() => {
    const counts = new Map<string, number>();
    for (const log of dailyLogs) {
      for (const s of log.symptoms) {
        counts.set(s.name, (counts.get(s.name) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [dailyLogs]);

  const moodCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const log of dailyLogs) {
      if (log.mood) {
        counts.set(log.mood, (counts.get(log.mood) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [dailyLogs]);

  const maxCycle = Math.max(35, ...cycleBars.map((b) => b.cycleLengthDays ?? 28));

  return (
    <div className="space-y-4 animate-fade-slide">
      {/* Summary Strip */}
      <section className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)]">
        <div className="flex items-center gap-2 mb-3">
          <CalendarCheck className="w-4 h-4 text-[var(--cc-accent)]" />
          <h2 className="text-sm font-semibold text-[var(--cc-text)]">Cycle Summary</h2>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-[var(--cc-surface-2)] p-3">
            <p className="text-lg font-bold tabular-nums text-[var(--cc-text)]">{summary.totalTrackedCycles}</p>
            <p className="text-[11px] text-[var(--cc-muted)]">Cycles Logged</p>
          </div>
          <div className="rounded-2xl bg-[var(--cc-surface-2)] p-3">
            <p className="text-lg font-bold tabular-nums text-[var(--cc-text)]">{summary.averageCycleLength}d</p>
            <p className="text-[11px] text-[var(--cc-muted)]">Avg Cycle</p>
          </div>
          <div className="rounded-2xl bg-[var(--cc-surface-2)] p-3">
            <p className="text-lg font-bold tabular-nums text-[var(--cc-text)]">{summary.averagePeriodDuration}d</p>
            <p className="text-[11px] text-[var(--cc-muted)]">Avg Period</p>
          </div>
        </div>
      </section>

      {/* Cycle Length Trend */}
      <section className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)]">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="w-4 h-4 text-[var(--cc-accent)]" />
          <h2 className="text-sm font-semibold text-[var(--cc-text)]">Cycle Length Trend</h2>
        </div>

        {cycleBars.length === 0 ? (
          <p className="text-xs text-[var(--cc-muted)] py-6 text-center">
            Log at least 2 regular periods to see your cycle length trend chart.
          </p>
        ) : (
          <div className="flex items-end justify-around gap-2 h-36 pt-4 px-1">
            {cycleBars.map((bar) => {
              const len = bar.cycleLengthDays ?? 28;
              const pct = Math.max(18, Math.round((len / maxCycle) * 100));
              return (
                <div key={bar.id} className="flex-1 flex flex-col items-center gap-1.5">
                  <span className="text-[11px] font-semibold tabular-nums text-[var(--cc-text)]">{len}d</span>
                  <div className="w-full max-w-[34px] h-24 flex items-end justify-center bg-[var(--cc-surface-2)] rounded-xl overflow-hidden">
                    <div
                      className="w-full rounded-t-xl bg-gradient-to-t from-[var(--cc-accent)] to-[var(--cc-primary)] transition-all duration-500"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-[var(--cc-muted)] truncate">
                    {formatShortDate(bar.startDate)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Top Symptoms */}
      <section className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)]">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4 text-[var(--cc-accent)]" />
          <h2 className="text-sm font-semibold text-[var(--cc-text)]">Frequent Symptoms</h2>
        </div>
        {topSymptoms.length === 0 ? (
          <p className="text-xs text-[var(--cc-muted)] py-3">
            No daily symptoms logged yet. Tap &ldquo;Log Symptoms&rdquo; on Home or Calendar.
          </p>
        ) : (
          <div className="space-y-2.5">
            {topSymptoms.map(([name, count]) => {
              const maxCount = topSymptoms[0][1];
              const widthPct = Math.round((count / maxCount) * 100);
              return (
                <div key={name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-[var(--cc-text)]">{name}</span>
                    <span className="text-[var(--cc-muted)]">{count}x</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--cc-surface-2)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--cc-primary)]"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Mood Distribution */}
      <section className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)]">
        <div className="flex items-center gap-2 mb-3">
          <Smile className="w-4 h-4 text-[var(--cc-accent)]" />
          <h2 className="text-sm font-semibold text-[var(--cc-text)]">Mood Patterns</h2>
        </div>
        {moodCounts.length === 0 ? (
          <p className="text-xs text-[var(--cc-muted)] py-2">No mood logs recorded yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {moodCounts.map(([mood, count]) => (
              <span
                key={mood}
                className="rounded-2xl bg-[var(--cc-surface-2)] border border-[var(--cc-border)] px-3 py-1.5 text-xs font-medium text-[var(--cc-text)]"
              >
                {mood} • {count}
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

import React from 'react';
import {
  Droplets,
  Calendar,
  Sparkles,
  Plus,
  CheckCircle2,
  Activity,
  Quote,
} from 'lucide-react';
import type { CycleSummary, DailyLog, UserSettings } from '../types/cycle';
import { formatDisplayDate, formatShortDate } from '../lib/dateUtils';
import { getPeriodDayQuote } from '../lib/notifications';

interface DashboardViewProps {
  summary: CycleSummary;
  todayLog: DailyLog | undefined;
  settings: UserSettings;
  onLogPeriodToday: () => void;
  onOpenSymptomSheet: () => void;
  onOpenAICare: () => void;
  onIncrementWater: () => void;
}

const PHASE_DESCRIPTIONS: Record<string, string> = {
  Menstrual: 'Rest, stay warm, and nourish with iron-rich foods.',
  Follicular: 'Estrogen rises—energy and focus feel brighter.',
  Ovulation: 'Mid-cycle peak. Stay hydrated and tune in.',
  Luteal: 'Progesterone rises. Gentle movement helps.',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  summary,
  todayLog,
  settings,
  onLogPeriodToday,
  onOpenSymptomSheet,
  onOpenAICare,
  onIncrementWater,
}) => {
  const radius = 82;
  const circumference = 2 * Math.PI * radius;
  const progress = summary.hasData ? Math.min(1, Math.max(0.06, summary.phaseProgress)) : 0.12;
  const strokeDashoffset = circumference * (1 - progress);

  const periodQuote = summary.hasData
    ? getPeriodDayQuote(summary.currentCycleDay)
    : null;

  const countdownLabel = !summary.hasData
    ? 'Tap below to start'
    : summary.isPeriodActiveToday
      ? 'Period active'
      : summary.daysUntilNextPeriod === 0
        ? 'Expected today'
        : summary.isLate
          ? `${summary.daysLate}d past est.`
          : `${summary.daysUntilNextPeriod}d remaining`;

  // 24 outer radial tick marks like the reference dial
  const ticks = Array.from({ length: 24 }, (_, i) => i * 15);

  return (
    <div className="space-y-4 animate-fade-slide">
      {/* Sculpted Radial Dial Hero */}
      <section className="relative overflow-hidden rounded-[28px] bg-[var(--cc-surface)] p-5 shadow-[var(--cc-shadow)] border border-[var(--cc-border)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, var(--cc-primary), transparent 70%)' }}
        />

        <div className="relative flex flex-col items-center">
          {/* Segmented Radial Dial with Outer Ticks */}
          <div className="relative w-56 h-56 flex items-center justify-center">
            <svg className="w-56 h-56" viewBox="0 0 220 220">
              {/* Outer precision tick marks */}
              {ticks.map((deg) => (
                <line
                  key={deg}
                  x1="110"
                  y1="8"
                  x2="110"
                  y2={deg % 45 === 0 ? '15' : '12'}
                  stroke="var(--cc-faint)"
                  strokeWidth={deg % 45 === 0 ? '2' : '1.2'}
                  strokeLinecap="round"
                  transform={`rotate(${deg} 110 110)`}
                  opacity={deg % 45 === 0 ? '0.65' : '0.35'}
                />
              ))}

              {/* Recessed inner disc */}
              <circle
                cx="110"
                cy="110"
                r="66"
                fill="var(--cc-surface-2)"
                stroke="var(--cc-border)"
                strokeWidth="1"
              />

              {/* Track */}
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="var(--cc-ring-track)"
                strokeWidth="14"
                strokeDasharray="16 5"
                transform="rotate(-90 110 110)"
              />

              {/* Glowing Active Arc */}
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="url(#redLightGrad)"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 110 110)"
                className="transition-all duration-700 ease-out"
                style={{ filter: 'drop-shadow(0 0 10px var(--cc-glow))' }}
              />

              <defs>
                <linearGradient id="redLightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--cc-primary)" />
                  <stop offset="100%" stopColor="#FF8A4C" />
                </linearGradient>
              </defs>
            </svg>

            {/* Center Readout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              {summary.hasData ? (
                <>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--cc-primary)]">
                    {summary.currentPhase ?? 'Cycle'}
                  </span>
                  <span className="text-4xl font-extrabold tracking-tight tabular-nums text-[var(--cc-text)] leading-none my-1">
                    {summary.currentCycleDay}
                  </span>
                  <span className="text-[11px] font-medium text-[var(--cc-muted)]">
                    {countdownLabel}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 text-[var(--cc-primary)] mb-1" />
                  <span className="text-sm font-bold text-[var(--cc-text)]">Red Light</span>
                  <span className="text-[11px] text-[var(--cc-muted)] mt-0.5">
                    {countdownLabel}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Phase Sub-Bar (FAST CHARGING | SLOW CHARGING style) */}
          <div className="mt-1 flex items-center gap-4 text-[11px] font-semibold tracking-wider uppercase">
            <span className="text-[var(--cc-text)]">
              {summary.currentPhase ? `${summary.currentPhase} Phase` : 'Ready to Track'}
            </span>
            <span className="text-[var(--cc-faint)]">•</span>
            <span className="text-[var(--cc-primary)]">
              {summary.predictedNextPeriodDate
                ? `Next ${formatShortDate(summary.predictedNextPeriodDate)}`
                : 'No Prediction Yet'}
            </span>
          </div>
          {summary.currentPhase && (
            <p className="mt-1.5 text-center text-xs text-[var(--cc-muted)] max-w-xs">
              {PHASE_DESCRIPTIONS[summary.currentPhase]}
            </p>
          )}
        </div>
      </section>

      {/* 3-Stat Pill Row (like 20 | 80 | 130 in reference image) */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-[var(--cc-surface)] p-3.5 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)]">
          <p className="text-xl font-bold tabular-nums text-[var(--cc-text)] leading-none">
            {summary.averageCycleLength}
            <span className="text-[11px] font-normal text-[var(--cc-muted)] ml-1">d</span>
          </p>
          <p className="text-[11px] text-[var(--cc-muted)] mt-1.5">Avg Cycle</p>
        </div>

        <div className="rounded-2xl bg-[var(--cc-surface)] p-3.5 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)]">
          <p className="text-xl font-bold tabular-nums text-[var(--cc-text)] leading-none">
            {summary.averagePeriodDuration}
            <span className="text-[11px] font-normal text-[var(--cc-muted)] ml-1">d</span>
          </p>
          <p className="text-[11px] text-[var(--cc-muted)] mt-1.5">Avg Period</p>
        </div>

        <div className="rounded-2xl bg-[var(--cc-surface)] p-3.5 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)]">
          <p className="text-xl font-bold tabular-nums text-[var(--cc-text)] leading-none">
            {summary.totalTrackedCycles}
            <span className="text-[11px] font-normal text-[var(--cc-muted)] ml-1">cyc</span>
          </p>
          <p className="text-[11px] text-[var(--cc-muted)] mt-1.5">Logged</p>
        </div>
      </section>

      {/* Asymmetric Bento Grid (Tall Left Card + Two Stacked Right Cards) */}
      <section className="grid grid-cols-2 gap-3">
        {/* Tall Featured Left Card */}
        <div className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-primary)]/45 flex flex-col justify-between min-h-[172px]">
          <div>
            <div className="w-9 h-9 rounded-2xl bg-[var(--cc-primary)]/15 flex items-center justify-center mb-3">
              {periodQuote ? (
                <Quote className="w-4 h-4 text-[var(--cc-primary)]" />
              ) : (
                <Calendar className="w-4 h-4 text-[var(--cc-primary)]" />
              )}
            </div>
            <h3 className="text-sm font-bold text-[var(--cc-text)]">
              {periodQuote ? periodQuote.title : 'Period Log'}
            </h3>
            <p className="text-[11px] text-[var(--cc-muted)] mt-1 leading-relaxed">
              {periodQuote
                ? periodQuote.quote
                : summary.lastPeriodStartDate
                  ? `Last: ${formatDisplayDate(summary.lastPeriodStartDate)}`
                  : 'Log your period start date to unlock predictions.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onLogPeriodToday}
            className="mt-3 w-full flex items-center justify-center gap-1.5 rounded-xl bg-[var(--cc-accent)] py-2.5 text-xs font-semibold text-white shadow-sm active:scale-[0.98] transition"
            style={{ boxShadow: '0 6px 18px -4px var(--cc-glow)' }}
          >
            {summary.isPeriodActiveToday ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Update Period</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Log Today</span>
              </>
            )}
          </button>
        </div>

        {/* Right Stacked Cards */}
        <div className="flex flex-col gap-3">
          {/* Hydration Card */}
          <div className="flex-1 rounded-[22px] bg-[var(--cc-surface)] p-3.5 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)] flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="w-7 h-7 rounded-xl bg-[var(--cc-surface-2)] flex items-center justify-center">
                <Droplets className="w-3.5 h-3.5 text-[var(--cc-primary)]" />
              </span>
              <button
                type="button"
                onClick={onIncrementWater}
                className="rounded-lg bg-[var(--cc-surface-2)] px-2 py-1 text-[10px] font-semibold text-[var(--cc-primary)] active:scale-95 transition"
              >
                +1 Glass
              </button>
            </div>
            <div className="mt-2">
              <h3 className="text-sm font-semibold text-[var(--cc-text)]">Hydration</h3>
              <p className="text-[11px] text-[var(--cc-muted)]">
                {todayLog?.waterGlasses ?? 0} glasses
                {settings.hydrationReminders.enabled
                  ? ` • ${settings.hydrationReminders.intervalMinutes}m`
                  : ' today'}
              </p>
            </div>
          </div>

          {/* Symptoms / AI Care Card */}
          <div className="flex-1 rounded-[22px] bg-[var(--cc-surface)] p-3.5 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)] flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="w-7 h-7 rounded-xl bg-[var(--cc-surface-2)] flex items-center justify-center">
                <Activity className="w-3.5 h-3.5 text-[var(--cc-primary)]" />
              </span>
              <button
                type="button"
                onClick={onOpenAICare}
                className="rounded-lg bg-[var(--cc-surface-2)] px-2 py-1 text-[10px] font-semibold text-[var(--cc-primary)]"
              >
                Ask AI
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenSymptomSheet}
              className="mt-2 text-left"
            >
              <h3 className="text-sm font-semibold text-[var(--cc-text)]">Symptoms</h3>
              <p className="text-[11px] text-[var(--cc-muted)] truncate">
                {todayLog?.symptoms.length
                  ? `${todayLog.symptoms.length} logged today`
                  : 'Tap to log mood & notes'}
              </p>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

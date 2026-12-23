import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  Calendar as CalendarIcon,
  Activity,
} from 'lucide-react';
import type { CycleSummary, DailyLog, PeriodEntry } from '../types/cycle';
import {
  buildCalendarStatusMap,
  getCycleHistoryIntervals,
} from '../lib/cycleEngine';
import {
  formatDisplayDate,
  getMonthGrid,
  getTodayISO,
} from '../lib/dateUtils';

interface CalendarViewProps {
  periods: PeriodEntry[];
  dailyLogs: DailyLog[];
  summary: CycleSummary;
  onAddPeriod: (defaultDate?: string) => void;
  onEditPeriod: (entry: PeriodEntry) => void;
  onDeletePeriod: (id: string) => void;
  onOpenDailyLog: (dateISO: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarView: React.FC<CalendarViewProps> = ({
  periods,
  dailyLogs,
  summary,
  onAddPeriod,
  onEditPeriod,
  onDeletePeriod,
  onOpenDailyLog,
}) => {
  const todayISO = getTodayISO();
  const [viewYear, setViewYear] = useState(() => Number(todayISO.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(todayISO.slice(5, 7)) - 1);
  const [selectedDate, setSelectedDate] = useState(todayISO);

  const statusMap = useMemo(
    () => buildCalendarStatusMap(periods, summary, todayISO),
    [periods, summary, todayISO]
  );

  const logByDate = useMemo(() => {
    const map = new Map<string, DailyLog>();
    for (const l of dailyLogs) {
      map.set(l.date, l);
    }
    return map;
  }, [dailyLogs]);

  const cells = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const historyRows = useMemo(() => getCycleHistoryIntervals(periods), [periods]);

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectedLog = logByDate.get(selectedDate);
  const selectedStatus = statusMap.get(selectedDate) ?? 'none';

  return (
    <div className="space-y-4 animate-fade-slide">
      {/* Calendar Card */}
      <section className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow)] border border-[var(--cc-border)]">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={prevMonth}
            className="p-2 rounded-xl hover:bg-[var(--cc-surface-2)] text-[var(--cc-text)]"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold text-[var(--cc-text)]">{monthTitle}</h2>
          <button
            type="button"
            onClick={nextMonth}
            className="p-2 rounded-xl hover:bg-[var(--cc-surface-2)] text-[var(--cc-text)]"
            aria-label="Next month"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
          {WEEKDAYS.map((wd) => (
            <span key={wd} className="text-[11px] font-medium text-[var(--cc-faint)] py-1">
              {wd}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell) => {
            const status = statusMap.get(cell.iso) ?? 'none';
            const hasLog = Boolean(
              logByDate.get(cell.iso)?.symptoms.length ||
                logByDate.get(cell.iso)?.mood ||
                logByDate.get(cell.iso)?.notes
            );
            const isSelected = cell.iso === selectedDate;
            const isToday = cell.iso === todayISO;

            let bgClass = 'text-[var(--cc-text)] hover:bg-[var(--cc-surface-2)]';
            if (!cell.inMonth) {
              bgClass = 'text-[var(--cc-faint)] opacity-45';
            } else if (status === 'period') {
              bgClass = 'bg-[var(--cc-accent)] text-white font-semibold';
            } else if (status === 'predicted-period') {
              bgClass =
                'border border-dashed border-[var(--cc-accent)] bg-[var(--cc-primary)]/15 text-[var(--cc-accent)] font-medium';
            } else if (status === 'ovulation') {
              bgClass =
                'bg-[var(--cc-ovulation-bg)] text-[var(--cc-ovulation-text)] font-semibold';
            } else if (status === 'fertile') {
              bgClass = 'bg-[var(--cc-fertile-bg)] text-[var(--cc-text)]';
            } else if (status === 'irregular') {
              bgClass = 'bg-amber-500/20 text-amber-500 font-semibold';
            }

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedDate(cell.iso)}
                className={`relative h-10 rounded-xl flex flex-col items-center justify-center text-xs transition ${bgClass} ${
                  isSelected ? 'ring-2 ring-[var(--cc-text)] ring-offset-1 ring-offset-[var(--cc-surface)]' : ''
                } ${isToday && status === 'none' ? 'border border-[var(--cc-primary)] font-semibold' : ''}`}
              >
                <span>{cell.day}</span>
                {hasLog && (
                  <span
                    className={`w-1 h-1 rounded-full mt-0.5 ${
                      status === 'period' ? 'bg-white' : 'bg-[var(--cc-accent)]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-4 pt-3 border-t border-[var(--cc-border)] flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-[var(--cc-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--cc-accent)]" />
            Period
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full border border-dashed border-[var(--cc-accent)] bg-[var(--cc-primary)]/20" />
            Predicted
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--cc-ovulation-bg)] border border-[var(--cc-border)]" />
            Ovulation / Fertile
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/50" />
            Irregular / Missed
          </span>
        </div>
      </section>

      {/* Selected Date Quick Actions */}
      <section className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-[var(--cc-muted)]">Selected Date</p>
            <h3 className="text-sm font-semibold text-[var(--cc-text)]">
              {formatDisplayDate(selectedDate)}
              {selectedStatus !== 'none' && (
                <span className="ml-2 text-xs font-normal text-[var(--cc-accent)] capitalize">
                  ({selectedStatus.replace('-', ' ')})
                </span>
              )}
            </h3>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onOpenDailyLog(selectedDate)}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--cc-surface-2)] border border-[var(--cc-border)] px-3 py-2 text-xs font-semibold text-[var(--cc-text)]"
            >
              <Activity className="w-3.5 h-3.5 text-[var(--cc-accent)]" />
              <span>Symptoms</span>
            </button>
            <button
              type="button"
              onClick={() => onAddPeriod(selectedDate)}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--cc-accent)] px-3 py-2 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Period</span>
            </button>
          </div>
        </div>

        {selectedLog && (selectedLog.symptoms.length > 0 || selectedLog.mood || selectedLog.notes) && (
          <div className="mt-3 pt-2.5 border-t border-[var(--cc-border)] text-xs text-[var(--cc-muted)] space-y-1">
            {selectedLog.mood && <p>Mood: {selectedLog.mood}</p>}
            {selectedLog.symptoms.length > 0 && (
              <p>
                Symptoms:{' '}
                {selectedLog.symptoms
                  .map((s) => `${s.name} (${s.severity})`)
                  .join(', ')}
              </p>
            )}
            {selectedLog.notes && <p className="italic">&ldquo;{selectedLog.notes}&rdquo;</p>}
          </div>
        )}
      </section>

      {/* Complete Period History */}
      <section className="rounded-[24px] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-sm)] border border-[var(--cc-border)]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-[var(--cc-accent)]" />
            <h3 className="text-sm font-semibold text-[var(--cc-text)]">
              Period History ({periods.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onAddPeriod()}
            className="inline-flex items-center gap-1 rounded-xl bg-[var(--cc-surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--cc-accent)]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Entry</span>
          </button>
        </div>

        {historyRows.length === 0 ? (
          <p className="text-xs text-[var(--cc-muted)] py-4 text-center">
            No period entries recorded yet. Tap &ldquo;Add Entry&rdquo; to log your start date.
          </p>
        ) : (
          <div className="space-y-2.5">
            {historyRows.map((row) => {
              const original = periods.find((p) => p.id === row.id)!;
              return (
                <div
                  key={row.id}
                  className="flex items-center justify-between rounded-2xl border border-[var(--cc-border)] bg-[var(--cc-bg)] p-3"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[var(--cc-text)]">
                        {formatDisplayDate(row.startDate)}
                        {row.endDate ? ` – ${formatDisplayDate(row.endDate)}` : ''}
                      </span>
                      {row.isMissedOrIrregular && (
                        <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-500">
                          Irregular / Missed
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--cc-muted)] mt-0.5">
                      {row.durationDays ? `${row.durationDays} days` : 'Ongoing / end date not set'}
                      {row.cycleLengthDays ? ` • ${row.cycleLengthDays}-day cycle` : ''}
                    </p>
                    {row.note && (
                      <p className="text-xs text-[var(--cc-muted)] mt-1 truncate">{row.note}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditPeriod(original)}
                      className="p-2 rounded-xl hover:bg-[var(--cc-surface-2)] text-[var(--cc-muted)]"
                      aria-label="Edit period entry"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePeriod(row.id)}
                      className="p-2 rounded-xl hover:bg-red-500/10 text-red-500"
                      aria-label="Delete period entry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

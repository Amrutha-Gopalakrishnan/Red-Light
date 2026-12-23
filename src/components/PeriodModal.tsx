import React, { useState } from 'react';
import { X, Calendar as CalendarIcon, AlertCircle } from 'lucide-react';
import type { PeriodEntry } from '../types/cycle';
import { getTodayISO } from '../lib/dateUtils';

interface PeriodModalProps {
  isOpen: boolean;
  initialEntry?: PeriodEntry | null;
  defaultStartDate?: string;
  onClose: () => void;
  onSave: (entry: PeriodEntry) => Promise<void>;
}

export const PeriodModal: React.FC<PeriodModalProps> = ({
  isOpen,
  initialEntry,
  defaultStartDate,
  onClose,
  onSave,
}) => {
  const [startDate, setStartDate] = useState(
    () => initialEntry?.startDate ?? defaultStartDate ?? getTodayISO()
  );
  const [endDate, setEndDate] = useState(() => initialEntry?.endDate ?? '');
  const [isMissedOrIrregular, setIsMissedOrIrregular] = useState(() =>
    Boolean(initialEntry?.isMissedOrIrregular)
  );
  const [note, setNote] = useState(() => initialEntry?.note ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate) {
      setError('Please select a start date.');
      return;
    }
    if (endDate && endDate < startDate) {
      setError('End date cannot be earlier than start date.');
      return;
    }
    setSaving(true);
    try {
      const now = Date.now();
      await onSave({
        id: initialEntry?.id ?? `period-${now}-${Math.random().toString(36).slice(2, 7)}`,
        startDate,
        endDate: endDate || undefined,
        isMissedOrIrregular,
        note: note.trim() || undefined,
        createdAt: initialEntry?.createdAt ?? now,
        updatedAt: now,
      });
      onClose();
    } catch {
      setError('Could not save period entry. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initialEntry ? 'Edit Period Entry' : 'Log Period'}
    >
      <div className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] bg-[var(--cc-bg)] border border-[var(--cc-border)] p-5 shadow-2xl animate-fade-slide">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--cc-border)]">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-[var(--cc-accent)]" />
            <h2 className="text-lg font-semibold text-[var(--cc-text)]">
              {initialEntry ? 'Edit Period Entry' : 'Log Period'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[var(--cc-surface-2)] text-[var(--cc-muted)]"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-2xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-500">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--cc-muted)] mb-1.5">
              Start Date *
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
              className="w-full rounded-2xl border border-[var(--cc-border-strong)] bg-[var(--cc-surface)] px-3.5 py-2.5 text-sm text-[var(--cc-text)] focus:outline-none focus:ring-2 focus:ring-[var(--cc-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cc-muted)] mb-1.5">
              End Date (optional — can add later)
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-2xl border border-[var(--cc-border-strong)] bg-[var(--cc-surface)] px-3.5 py-2.5 text-sm text-[var(--cc-text)] focus:outline-none focus:ring-2 focus:ring-[var(--cc-primary)]"
            />
          </div>

          <label className="flex items-start gap-3 rounded-2xl bg-[var(--cc-surface)] border border-[var(--cc-border)] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isMissedOrIrregular}
              onChange={(e) => setIsMissedOrIrregular(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-[var(--cc-accent)]"
            />
            <div>
              <span className="block text-sm font-medium text-[var(--cc-text)]">
                Mark as missed or irregular cycle
              </span>
              <span className="block text-xs text-[var(--cc-muted)]">
                Kept in your history without skewing regular cycle length averages.
              </span>
            </div>
          </label>

          <div>
            <label className="block text-xs font-medium text-[var(--cc-muted)] mb-1.5">
              Note (optional)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Lighter flow than usual, started after travel..."
              className="w-full rounded-2xl border border-[var(--cc-border-strong)] bg-[var(--cc-surface)] px-3.5 py-2.5 text-sm text-[var(--cc-text)] placeholder:text-[var(--cc-faint)] focus:outline-none focus:ring-2 focus:ring-[var(--cc-primary)]"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-2xl border border-[var(--cc-border-strong)] bg-[var(--cc-surface)] py-3 text-sm font-medium text-[var(--cc-text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-2xl bg-[var(--cc-accent)] py-3 text-sm font-semibold text-white shadow-sm active:scale-[0.99] transition disabled:opacity-60"
            >
              {saving ? 'Saving...' : initialEntry ? 'Update Entry' : 'Save Period'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { X, Save } from 'lucide-react';
import {
  MOOD_OPTIONS,
  SYMPTOM_OPTIONS,
  type DailyLog,
  type MoodType,
  type SymptomEntry,
  type SymptomSeverity,
  type SymptomType,
} from '../types/cycle';
import { formatDisplayDate } from '../lib/dateUtils';

interface DailyLogModalProps {
  isOpen: boolean;
  dateISO: string;
  existingLog?: DailyLog;
  onClose: () => void;
  onSave: (log: DailyLog) => Promise<void>;
}

const SEVERITIES: SymptomSeverity[] = ['mild', 'moderate', 'severe'];

export const DailyLogModal: React.FC<DailyLogModalProps> = ({
  isOpen,
  dateISO,
  existingLog,
  onClose,
  onSave,
}) => {
  const [symptoms, setSymptoms] = useState<SymptomEntry[]>(
    () => existingLog?.symptoms ?? []
  );
  const [mood, setMood] = useState<MoodType | undefined>(() => existingLog?.mood);
  const [notes, setNotes] = useState(() => existingLog?.notes ?? '');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const toggleSymptom = (name: SymptomType) => {
    setSymptoms((prev) => {
      const exists = prev.find((s) => s.name === name);
      if (exists) {
        return prev.filter((s) => s.name !== name);
      }
      return [...prev, { name, severity: 'mild' }];
    });
  };

  const setSeverity = (name: SymptomType, severity: SymptomSeverity) => {
    setSymptoms((prev) =>
      prev.map((s) => (s.name === name ? { ...s, severity } : s))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        date: dateISO,
        symptoms,
        mood,
        notes: notes.trim() || undefined,
        flow: existingLog?.flow,
        waterGlasses: existingLog?.waterGlasses ?? 0,
        updatedAt: Date.now(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Symptoms and Mood"
    >
      <div className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[var(--cc-bg)] border border-[var(--cc-border)] p-5 shadow-2xl animate-fade-slide">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--cc-border)]">
          <div>
            <p className="text-xs font-medium text-[var(--cc-muted)]">Daily Wellness Log</p>
            <h2 className="text-lg font-semibold text-[var(--cc-text)]">
              {formatDisplayDate(dateISO)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[var(--cc-surface-2)] text-[var(--cc-muted)]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* Symptoms */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--cc-muted)] mb-2">
              Symptoms
            </h3>
            <div className="space-y-2">
              {SYMPTOM_OPTIONS.map((name) => {
                const selected = symptoms.find((s) => s.name === name);
                return (
                  <div
                    key={name}
                    className={`rounded-2xl border p-2.5 transition ${
                      selected
                        ? 'border-[var(--cc-primary)] bg-[var(--cc-surface)]'
                        : 'border-[var(--cc-border)] bg-[var(--cc-surface)]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => toggleSymptom(name)}
                        className="flex-1 text-left text-sm font-medium text-[var(--cc-text)]"
                      >
                        {name}
                      </button>
                      {selected ? (
                        <div className="flex items-center gap-1">
                          {SEVERITIES.map((sev) => (
                            <button
                              key={sev}
                              type="button"
                              onClick={() => setSeverity(name, sev)}
                              className={`rounded-lg px-2 py-1 text-[11px] font-medium capitalize transition ${
                                selected.severity === sev
                                  ? 'bg-[var(--cc-accent)] text-white'
                                  : 'bg-[var(--cc-surface-2)] text-[var(--cc-muted)]'
                              }`}
                            >
                              {sev}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleSymptom(name)}
                          className="text-xs text-[var(--cc-accent)] font-medium px-2 py-1"
                        >
                          + Add
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mood */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--cc-muted)] mb-2">
              Mood
            </h3>
            <div className="flex flex-wrap gap-2">
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood((prev) => (prev === m ? undefined : m))}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    mood === m
                      ? 'bg-[var(--cc-accent)] text-white shadow-xs'
                      : 'bg-[var(--cc-surface)] border border-[var(--cc-border-strong)] text-[var(--cc-text)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--cc-muted)] mb-2">
              Daily Notes
            </h3>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How are you feeling today? Note sleep, energy, or triggers..."
              className="w-full rounded-2xl border border-[var(--cc-border-strong)] bg-[var(--cc-surface)] p-3 text-sm text-[var(--cc-text)] placeholder:text-[var(--cc-faint)] focus:outline-none focus:ring-2 focus:ring-[var(--cc-primary)]"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--cc-accent)] py-3 text-sm font-semibold text-white shadow-sm active:scale-[0.99] transition disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Daily Log'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

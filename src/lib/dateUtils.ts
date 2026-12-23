/**
 * Pure local YYYY-MM-DD date helpers to avoid UTC timezone off-by-one shifts.
 */

export function getTodayISO(): string {
  const now = new Date();
  return formatDateISO(now);
}

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDaysISO(iso: string, days: number): string {
  const dt = parseDateISO(iso);
  dt.setDate(dt.getDate() + days);
  return formatDateISO(dt);
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const a = parseDateISO(fromISO);
  const b = parseDateISO(toISO);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function formatDisplayDate(iso: string): string {
  const dt = parseDateISO(iso);
  return dt.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(iso: string): string {
  const dt = parseDateISO(iso);
  return dt.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function getMonthGrid(year: number, monthIndex: number): Array<{ iso: string; inMonth: boolean; day: number }> {
  const firstOfMonth = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  const startWeekday = firstOfMonth.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0, 12, 0, 0, 0).getDate();

  const cells: Array<{ iso: string; inMonth: boolean; day: number }> = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const dt = new Date(year, monthIndex, -i, 12, 0, 0, 0);
    cells.push({ iso: formatDateISO(dt), inMonth: false, day: dt.getDate() });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, monthIndex, d, 12, 0, 0, 0);
    cells.push({ iso: formatDateISO(dt), inMonth: true, day: d });
  }

  const remaining = (7 - (cells.length % 7)) % 7;
  for (let i = 1; i <= remaining; i++) {
    const dt = new Date(year, monthIndex + 1, i, 12, 0, 0, 0);
    cells.push({ iso: formatDateISO(dt), inMonth: false, day: dt.getDate() });
  }

  return cells;
}

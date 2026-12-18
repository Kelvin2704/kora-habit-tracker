import { Language } from '../types/habit';

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getTodayKey(): string {
  return toDateKey(getToday());
}

export function addDays(date: Date, offset: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + offset);
  return d;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function isFutureDate(dateKey: string): boolean {
  return dateKey > getTodayKey();
}

export function isPastDate(dateKey: string): boolean {
  return dateKey < getTodayKey();
}

export function isTodayDate(dateKey: string): boolean {
  return dateKey === getTodayKey();
}

export function formatShortDate(date: Date, lang: Language): string {
  return date.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatLongDate(date: Date, lang: Language): string {
  return date.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatRangeLabel(weekStart: Date, lang: Language): string {
  const weekEnd = addDays(weekStart, 6);
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  const s = weekStart.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const e = weekEnd.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  return `${s} – ${e}`;
}

export function formatMonthYear(date: Date, lang: Language): string {
  if (lang === 'vi') {
    return `Tháng ${date.getMonth() + 1}/${date.getFullYear()}`;
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

export function getWeekdayLabels(lang: Language): string[] {
  return lang === 'vi'
    ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
    : ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
}

export function getNowTimeStr(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

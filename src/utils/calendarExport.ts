import { Habit, Language } from '../types/habit';
import { addDays, toDateKey } from './dates';
import { getHabitReminderTimes, getHabitSlots, parseHHMM } from './schedule';

const ICS_WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const;

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatIcsDateTime(date: Date, hhmm: string, addMinutes = 0): string {
  const totalMins = parseHHMM(hhmm, 8 * 60) + addMinutes;
  const dayOffset = Math.floor(totalMins / (24 * 60));
  const normalizedMins = ((totalMins % (24 * 60)) + 24 * 60) % (24 * 60);
  const targetDate = dayOffset === 0 ? date : addDays(date, dayOffset);
  const datePart = toDateKey(targetDate).replace(/-/g, '');
  const hh = String(Math.floor(normalizedMins / 60)).padStart(2, '0');
  const mm = String(normalizedMins % 60).padStart(2, '0');
  return `${datePart}T${hh}${mm}00`;
}

function getNextScheduledDate(days: number[], baseDate: Date): Date {
  const validDays = new Set(days.length > 0 ? days : [0, 1, 2, 3, 4, 5, 6]);
  for (let offset = 0; offset < 7; offset++) {
    const candidate = addDays(baseDate, offset);
    if (validDays.has(candidate.getDay())) return candidate;
  }
  return baseDate;
}

function formatUtcStamp(now: Date): string {
  return now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Builds an RFC 5545 .ics calendar payload containing recurring VEVENT + VALARM
 * reminders for all active habits that have timed reminders enabled.
 */
export function buildHabitsCalendarIcs(
  habits: Habit[],
  language: Language,
  now: Date = new Date()
): { ics: string; eventCount: number } {
  const dtStamp = formatUtcStamp(now);
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kora Habit Tracker//Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText('Kora Habit Reminders')}`,
  ];

  let eventCount = 0;

  habits
    .filter((habit) => !habit.archived && habit.reminderEnabled !== false)
    .forEach((habit) => {
      const times = getHabitReminderTimes(habit);
      if (times.length === 0) return;

      const slots = habit.timeOfDay === 'Anytime' ? getHabitSlots(habit) : [];
      const validDays = (habit.days.length > 0 ? habit.days : [0, 1, 2, 3, 4, 5, 6])
        .slice()
        .sort((a, b) => a - b);
      const byDay = validDays.map((dayIdx) => ICS_WEEKDAYS[dayIdx]).join(',');
      const startDate = getNextScheduledDate(validDays, now);
      const durationMins = habit.type === 'counter' ? 15 : Math.max(5, habit.duration || 15);

      times.forEach((slotTime, index) => {
        const slotTarget = slots[index]?.target ?? habit.target;
        const summary =
          habit.type === 'counter'
            ? `Kora: ${habit.name} (${slotTarget} ${habit.unit})`
            : `Kora: ${habit.name}`;
        const descParts = [
          habit.note?.trim(),
          language === 'vi'
            ? 'Mở Kora để check-in và giữ chuỗi ngày của bạn.'
            : 'Open Kora to check in and keep your streak going.',
        ].filter(Boolean);
        const description = descParts.join('\n');

        const dtStart = formatIcsDateTime(startDate, slotTime, 0);
        const dtEnd = formatIcsDateTime(startDate, slotTime, durationMins);
        const uid = `${habit.id}-${slotTime.replace(':', '')}@kora.app`;

        lines.push(
          'BEGIN:VEVENT',
          `UID:${uid}`,
          `DTSTAMP:${dtStamp}`,
          `DTSTART:${dtStart}`,
          `DTEND:${dtEnd}`,
          `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
          `SUMMARY:${escapeIcsText(summary)}`,
          `DESCRIPTION:${escapeIcsText(description)}`,
          'BEGIN:VALARM',
          'TRIGGER:PT0M',
          'ACTION:DISPLAY',
          `DESCRIPTION:${escapeIcsText(summary)}`,
          'END:VALARM',
          'END:VEVENT'
        );
        eventCount++;
      });
    });

  lines.push('END:VCALENDAR');
  return {
    ics: `${lines.join('\r\n')}\r\n`,
    eventCount,
  };
}

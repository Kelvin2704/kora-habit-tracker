import { Platform } from 'react-native';
import { Habit, HabitLog, LogsByDate } from '../types/habit';

export function parseHHMM(str: string | undefined, fallbackMins: number): number {
  if (!str) return fallbackMins;
  const match = str.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return fallbackMins;
  const h = Math.min(23, Math.max(0, parseInt(match[1], 10)));
  const m = Math.min(59, Math.max(0, parseInt(match[2], 10)));
  return h * 60 + m;
}

export function formatHHMM(totalMins: number): string {
  const clamped = Math.min(23 * 60 + 55, Math.max(0, Math.round(totalMins)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Evenly distributes `count` checkpoints across [startHHMM, endHHMM],
 * snapping intermediate times to 5-minute boundaries for readability.
 */
export function generateEvenSlots(
  count: number,
  startHHMM = '08:00',
  endHHMM = '20:00'
): string[] {
  const n = Math.max(1, Math.min(10, Math.round(count)));
  const start = parseHHMM(startHHMM, 8 * 60);
  let end = parseHHMM(endHHMM, 20 * 60);
  if (end <= start) end = Math.min(23 * 60 + 30, start + 60 * Math.max(2, n));

  if (n === 1) return [formatHHMM(start)];

  const step = (end - start) / (n - 1);
  const slots: string[] = [];
  for (let i = 0; i < n; i++) {
    const raw = start + step * i;
    const snapped = i === 0 || i === n - 1 ? raw : Math.round(raw / 5) * 5;
    const formatted = formatHHMM(snapped);
    if (!slots.includes(formatted)) {
      slots.push(formatted);
    }
  }
  return slots;
}

/**
 * Returns the active checkpoint slots for an Anytime habit (if split),
 * or empty array if not split.
 */
export function getAnytimeSplitSlots(habit: Habit): string[] {
  if (habit.timeOfDay !== 'Anytime') return [];
  if (habit.reminderSlots && habit.reminderSlots.length > 0) {
    return habit.reminderSlots;
  }
  if (habit.distributeEvenly) {
    const count = habit.type === 'counter' ? Math.max(2, habit.target) : 3;
    return generateEvenSlots(
      count,
      habit.activeWindowStart || '08:00',
      habit.activeWindowEnd || '20:00'
    );
  }
  return [];
}

export interface HabitSlot {
  time: string;
  target: number;
}

export function getHabitLockedUntil(habit: Habit, now: string, slotTime?: string): string | null {
  const time = slotTime ?? (habit.timeOfDay === 'Anytime' ? null : habit.time || '08:00');
  return time && parseHHMM(now, 0) < parseHHMM(time, 8 * 60) ? time : null;
}

export function getHabitSlots(habit: Habit): HabitSlot[] {
  const times = [...new Set(getAnytimeSplitSlots(habit))].sort();
  if (habit.type === 'checkin') return times.map((time) => ({ time, target: 1 }));
  const activeTimes = times.slice(0, habit.target);
  return activeTimes.map((time, index) => ({
    time,
    target: Math.floor(habit.target / activeTimes.length) +
      (index < habit.target % activeTimes.length ? 1 : 0),
  }));
}

export function getHabitLogTarget(habit: Habit, log: HabitLog): number {
  return log.slotGoal ?? habit.target;
}

export function isHabitLogComplete(habit: Habit, log: HabitLog): boolean {
  return !log.skipped && log.value >= getHabitLogTarget(habit, log);
}

export function getSlotValue(log: HabitLog, slot: HabitSlot): number {
  return Math.min(slot.target, log.slotValues?.[slot.time] ?? 0);
}

export function getUnassignedProgress(log: HabitLog, slots: HabitSlot[]): number {
  return Math.max(0, log.value - slots.reduce((sum, slot) => sum + getSlotValue(log, slot), 0));
}

export function applyHabitSlotAction(
  log: HabitLog,
  slots: HabitSlot[],
  time: string,
  action: 'toggle' | 1 | -1
): HabitLog {
  const slot = slots.find((item) => item.time === time);
  if (!slot || log.skipped) return log;

  const previous = getSlotValue(log, slot);
  const next = action === 'toggle'
    ? previous === slot.target ? 0 : slot.target
    : Math.max(0, Math.min(slot.target, previous + action));
  if (next === previous) return log;

  const slotGoal = slots.reduce((sum, item) => sum + item.target, 0);
  const slotValues = Object.fromEntries(
    slots.map((item) => [item.time, item.time === time ? next : getSlotValue(log, item)])
  );
  // Older logs may have an aggregate without times. Keep it unassigned until
  // an explicit slot action is recorded; never mark a time from the aggregate.
  return {
    ...log,
    value: Math.max(0, Math.min(slotGoal, log.value + next - previous)),
    slotValues,
    slotGoal,
  };
}

/**
 * Returns all reminder times (HH:MM) for a habit if reminders are enabled.
 */
export function getHabitReminderTimes(habit: Habit): string[] {
  if (habit.reminderEnabled === false) return [];
  if (habit.timeOfDay === 'Anytime') {
    return getHabitSlots(habit).map((slot) => slot.time);
  }
  return [habit.time || '08:00'];
}

export interface UpcomingReminder {
  habit: Habit;
  time: string;
  slotIndex: number;
  slotTotal: number;
}

/**
 * Finds the next upcoming reminder for Today across scheduled habits.
 */
export function getNextUpcomingReminder(
  scheduledToday: Habit[],
  logs: LogsByDate,
  todayKey: string,
  nowHHMM: string
): UpcomingReminder | null {
  const candidates: UpcomingReminder[] = [];

  scheduledToday.forEach((h) => {
    if (h.reminderEnabled === false) return;
    const log = logs[todayKey]?.[h.id] ?? { value: 0, skipped: false };
    if (log.skipped || isHabitLogComplete(h, log)) return;

    const times = getHabitReminderTimes(h);
    if (times.length === 0) return;

    if (h.timeOfDay === 'Anytime') {
      const slots = getHabitSlots(h);
      const idx = slots.findIndex((slot) => slot.time >= nowHHMM && getSlotValue(log, slot) < slot.target);
      if (idx >= 0) {
        candidates.push({
          habit: h,
          time: slots[idx].time,
          slotIndex: idx,
          slotTotal: times.length,
        });
      }
    } else {
      const t = times[0];
      if (t >= nowHHMM) {
        candidates.push({ habit: h, time: t, slotIndex: 0, slotTotal: 1 });
      }
    }
  });

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.time.localeCompare(b.time));
  return candidates[0];
}

export async function requestSystemNotificationPermission(): Promise<
  'granted' | 'denied' | 'unsupported'
> {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window) {
    try {
      if (Notification.permission === 'granted') return 'granted';
      const result = await Notification.requestPermission();
      return result === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  return 'unsupported';
}

export function sendSystemNotification(title: string, body: string): boolean {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window) {
    try {
      if (Notification.permission === 'granted') {
        new Notification(title, { body });
        return true;
      }
    } catch {
      // Ignore notification errors in restricted contexts
    }
  }
  return false;
}

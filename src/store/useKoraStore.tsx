import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import {
  AppState,
  CelebrationEvent,
  DayStats,
  Habit,
  HabitLog,
  Language,
} from '../types/habit';
import { createSampleState } from '../data/seed';
import { DARK_THEME, LIGHT_THEME, ThemePalette } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import {
  addDays,
  getToday,
  getTodayKey,
  isFutureDate,
  parseDateKey,
  toDateKey,
} from '../utils/dates';

const STORAGE_KEY = 'kora_expo_state_v1';

interface KoraContextValue {
  state: AppState;
  hydrated: boolean;
  theme: ThemePalette;
  selectedDateKey: string;
  setSelectedDateKey: (dateKey: string) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  celebration: CelebrationEvent | null;
  dismissCelebration: () => void;
  getScheduledHabitsForDate: (dateKey: string) => Habit[];
  getLog: (dateKey: string, habitId: string) => HabitLog;
  isHabitCompleted: (habit: Habit, log: HabitLog) => boolean;
  getDayStats: (dateKey: string) => DayStats;
  getOverallStreak: () => number;
  getHabitStreak: (habit: Habit) => number;
  getHabitBestStreak: (habit: Habit) => number;
  getHabit30DayRate: (habit: Habit) => number;
  toggleCheckin: (habitId: string) => void;
  incrementHabit: (habitId: string, delta?: number) => void;
  toggleSkipHabit: (habitId: string) => void;
  upsertHabit: (habit: Omit<Habit, 'id'> & { id?: string }) => void;
  deleteHabit: (habitId: string) => void;
  toggleTheme: () => void;
  toggleHaptics: () => void;
  setLanguage: (lang: Language) => void;
  setReminderTime: (time: string) => void;
  resetSampleData: () => void;
}

const KoraContext = createContext<KoraContextValue | null>(null);

function computeDayStats(state: AppState, dateKey: string): DayStats {
  const dow = parseDateKey(dateKey).getDay();
  const scheduled = state.habits.filter((h) => h.days.includes(dow));
  let completed = 0;
  let skipped = 0;
  scheduled.forEach((h) => {
    const log = state.logs[dateKey]?.[h.id] ?? { value: 0, skipped: false };
    if (log.skipped) skipped++;
    else if (log.value >= h.target) completed++;
  });
  const activeTotal = Math.max(0, scheduled.length - skipped);
  const pct =
    activeTotal === 0
      ? scheduled.length > 0
        ? 100
        : 0
      : Math.round((completed / activeTotal) * 100);
  return { total: scheduled.length, activeTotal, completed, skipped, pct };
}

function computeOverallStreak(state: AppState): number {
  const today = getToday();
  const todayKey = toDateKey(today);
  const todayStats = computeDayStats(state, todayKey);
  const startOffset = todayStats.pct >= 80 ? 0 : 1;
  let streak = 0;
  for (let i = startOffset; i < 60; i++) {
    const stats = computeDayStats(state, toDateKey(addDays(today, -i)));
    if (stats.total === 0) continue;
    if (stats.pct >= 60) streak++;
    else break;
  }
  return streak;
}

function computeHabitStreak(state: AppState, habit: Habit): number {
  const today = getToday();
  const todayKey = toDateKey(today);
  const todayLog = state.logs[todayKey]?.[habit.id] ?? { value: 0, skipped: false };
  const startOffset =
    (!todayLog.skipped && todayLog.value >= habit.target) || todayLog.skipped ? 0 : 1;
  let streak = 0;
  for (let i = startOffset; i < 60; i++) {
    const d = addDays(today, -i);
    if (!habit.days.includes(d.getDay())) continue;
    const log = state.logs[toDateKey(d)]?.[habit.id] ?? { value: 0, skipped: false };
    if ((!log.skipped && log.value >= habit.target) || log.skipped) streak++;
    else break;
  }
  return streak;
}

export const KoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => createSampleState());
  const [hydrated, setHydrated] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getTodayKey());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!mounted) return;
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AppState>;
          if (parsed && Array.isArray(parsed.habits) && parsed.logs) {
            const savedSettings = parsed.settings;
            setState({
              habits: parsed.habits,
              logs: parsed.logs,
              settings: {
                darkMode: savedSettings?.darkMode ?? false,
                hapticsEnabled: savedSettings?.hapticsEnabled ?? true,
                reminderTime: savedSettings?.reminderTime ?? '08:30',
                language: savedSettings?.language ?? 'vi',
              },
            });
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setHydrated(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const persist = useCallback((next: AppState) => {
    setState(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const dismissCelebration = useCallback(() => {
    setCelebration(null);
  }, []);

  const triggerHaptic = useCallback(
    (kind: 'light' | 'success' | 'heavy') => {
      if (!state.settings.hapticsEnabled) return;
      if (kind === 'success') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else if (kind === 'heavy') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    },
    [state.settings.hapticsEnabled]
  );

  const getScheduledHabitsForDate = useCallback(
    (dateKey: string) => {
      const dow = parseDateKey(dateKey).getDay();
      return state.habits
        .filter((h) => h.days.includes(dow))
        .sort((a, b) => (a.time || '08:00').localeCompare(b.time || '08:00'));
    },
    [state.habits]
  );

  const getLog = useCallback(
    (dateKey: string, habitId: string): HabitLog => {
      return state.logs[dateKey]?.[habitId] ?? { value: 0, skipped: false };
    },
    [state.logs]
  );

  const isHabitCompleted = useCallback((habit: Habit, log: HabitLog) => {
    return !log.skipped && log.value >= habit.target;
  }, []);

  const getDayStats = useCallback(
    (dateKey: string) => computeDayStats(state, dateKey),
    [state]
  );

  const getOverallStreak = useCallback(() => computeOverallStreak(state), [state]);

  const getHabitStreak = useCallback(
    (habit: Habit) => computeHabitStreak(state, habit),
    [state]
  );

  const getHabitBestStreak = useCallback(
    (habit: Habit) => {
      const today = getToday();
      let best = 0;
      let cur = 0;
      for (let i = 29; i >= 0; i--) {
        const d = addDays(today, -i);
        if (!habit.days.includes(d.getDay())) continue;
        const log = state.logs[toDateKey(d)]?.[habit.id] ?? { value: 0, skipped: false };
        if ((!log.skipped && log.value >= habit.target) || log.skipped) {
          cur++;
          if (cur > best) best = cur;
        } else {
          cur = 0;
        }
      }
      return Math.max(best, computeHabitStreak(state, habit));
    },
    [state]
  );

  const getHabit30DayRate = useCallback(
    (habit: Habit) => {
      const today = getToday();
      let scheduled = 0;
      let completed = 0;
      for (let i = 29; i >= 0; i--) {
        const d = addDays(today, -i);
        if (!habit.days.includes(d.getDay())) continue;
        const log = state.logs[toDateKey(d)]?.[habit.id] ?? { value: 0, skipped: false };
        if (log.skipped) continue;
        scheduled++;
        if (log.value >= habit.target) completed++;
      }
      return scheduled === 0 ? 0 : Math.round((completed / scheduled) * 100);
    },
    [state]
  );

  const maybeCelebrate = useCallback(
    (habit: Habit, nextState: AppState, prevStreak: number, prevDayPct: number) => {
      const newStreak = computeOverallStreak(nextState);
      const newStats = computeDayStats(nextState, selectedDateKey);
      const reachedFullDay = newStats.pct === 100 && prevDayPct < 100;
      const extendedStreak = selectedDateKey === getTodayKey() && newStreak > prevStreak;

      if (reachedFullDay || extendedStreak) {
        triggerHaptic('success');
        setCelebration({
          kind: 'streak',
          streakCount: Math.max(1, newStreak),
          isFullDay: reachedFullDay,
          habitName: habit.name,
        });
      } else {
        triggerHaptic('heavy');
        setCelebration({
          kind: 'habit',
          habit,
          habitStreak: computeHabitStreak(nextState, habit),
        });
      }
    },
    [selectedDateKey, triggerHaptic]
  );

  const toggleCheckin = useCallback(
    (habitId: string) => {
      const dict = getDict(state.settings.language);
      if (isFutureDate(selectedDateKey)) {
        showToast(dict.toastFuture);
        return;
      }
      const habit = state.habits.find((h) => h.id === habitId);
      if (!habit) return;

      const current = state.logs[selectedDateKey]?.[habitId] ?? { value: 0, skipped: false };
      const prevStreak = computeOverallStreak(state);
      const prevDayPct = computeDayStats(state, selectedDateKey).pct;
      const completingNow = current.skipped || current.value < habit.target;

      const nextLogs = {
        ...state.logs,
        [selectedDateKey]: {
          ...(state.logs[selectedDateKey] ?? {}),
          [habitId]: { value: completingNow ? habit.target : 0, skipped: false },
        },
      };
      const nextState: AppState = { ...state, logs: nextLogs };
      persist(nextState);

      if (completingNow) {
        maybeCelebrate(habit, nextState, prevStreak, prevDayPct);
      } else {
        triggerHaptic('light');
      }
    },
    [state, selectedDateKey, persist, maybeCelebrate, showToast, triggerHaptic]
  );

  const incrementHabit = useCallback(
    (habitId: string, delta = 1) => {
      const dict = getDict(state.settings.language);
      if (isFutureDate(selectedDateKey)) {
        showToast(dict.toastFuture);
        return;
      }
      const habit = state.habits.find((h) => h.id === habitId);
      if (!habit) return;

      const current = state.logs[selectedDateKey]?.[habitId] ?? { value: 0, skipped: false };
      const prevStreak = computeOverallStreak(state);
      const prevDayPct = computeDayStats(state, selectedDateKey).pct;
      const wasDone = !current.skipped && current.value >= habit.target;
      const nextVal = Math.max(
        0,
        Math.min(habit.target, (current.skipped ? 0 : current.value) + delta)
      );

      const nextLogs = {
        ...state.logs,
        [selectedDateKey]: {
          ...(state.logs[selectedDateKey] ?? {}),
          [habitId]: { value: nextVal, skipped: false },
        },
      };
      const nextState: AppState = { ...state, logs: nextLogs };
      persist(nextState);

      if (!wasDone && nextVal >= habit.target) {
        maybeCelebrate(habit, nextState, prevStreak, prevDayPct);
      } else {
        triggerHaptic('light');
      }
    },
    [state, selectedDateKey, persist, maybeCelebrate, showToast, triggerHaptic]
  );

  const toggleSkipHabit = useCallback(
    (habitId: string) => {
      const dict = getDict(state.settings.language);
      if (isFutureDate(selectedDateKey)) {
        showToast(dict.toastFuture);
        return;
      }
      const current = state.logs[selectedDateKey]?.[habitId] ?? { value: 0, skipped: false };
      const nextSkip = !current.skipped;
      const nextLogs = {
        ...state.logs,
        [selectedDateKey]: {
          ...(state.logs[selectedDateKey] ?? {}),
          [habitId]: { value: 0, skipped: nextSkip },
        },
      };
      persist({ ...state, logs: nextLogs });
      triggerHaptic('light');
      showToast(nextSkip ? dict.toastRest : dict.toastRestOff);
    },
    [state, selectedDateKey, persist, showToast, triggerHaptic]
  );

  const upsertHabit = useCallback(
    (input: Omit<Habit, 'id'> & { id?: string }) => {
      const dict = getDict(state.settings.language);
      let nextHabits: Habit[];
      if (input.id) {
        nextHabits = state.habits.map((h) =>
          h.id === input.id ? { ...h, ...input, id: input.id } : h
        );
        showToast(dict.toastUpdated);
      } else {
        const created: Habit = { ...input, id: `h_${Date.now()}` };
        nextHabits = [...state.habits, created];
        showToast(dict.toastCreated);
      }
      persist({ ...state, habits: nextHabits });
      triggerHaptic('light');
    },
    [state, persist, showToast, triggerHaptic]
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      const dict = getDict(state.settings.language);
      persist({ ...state, habits: state.habits.filter((h) => h.id !== habitId) });
      triggerHaptic('light');
      showToast(dict.toastDeleted);
    },
    [state, persist, showToast, triggerHaptic]
  );

  const toggleTheme = useCallback(() => {
    persist({
      ...state,
      settings: { ...state.settings, darkMode: !state.settings.darkMode },
    });
    triggerHaptic('light');
  }, [state, persist, triggerHaptic]);

  const toggleHaptics = useCallback(() => {
    const next = !state.settings.hapticsEnabled;
    persist({
      ...state,
      settings: { ...state.settings, hapticsEnabled: next },
    });
    if (next) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, [state, persist]);

  const setLanguage = useCallback(
    (language: Language) => {
      persist({ ...state, settings: { ...state.settings, language } });
      triggerHaptic('light');
    },
    [state, persist, triggerHaptic]
  );

  const setReminderTime = useCallback(
    (reminderTime: string) => {
      persist({ ...state, settings: { ...state.settings, reminderTime } });
    },
    [state, persist]
  );

  const resetSampleData = useCallback(() => {
    const dict = getDict(state.settings.language);
    const sample = createSampleState();
    sample.settings.darkMode = state.settings.darkMode;
    sample.settings.language = state.settings.language;
    sample.settings.hapticsEnabled = state.settings.hapticsEnabled;
    persist(sample);
    setSelectedDateKey(getTodayKey());
    triggerHaptic('light');
    showToast(dict.toastReset);
  }, [state.settings, persist, showToast, triggerHaptic]);

  const theme = useMemo(
    () => (state.settings.darkMode ? DARK_THEME : LIGHT_THEME),
    [state.settings.darkMode]
  );

  const value = useMemo<KoraContextValue>(
    () => ({
      state,
      hydrated,
      theme,
      selectedDateKey,
      setSelectedDateKey,
      toastMessage,
      showToast,
      celebration,
      dismissCelebration,
      getScheduledHabitsForDate,
      getLog,
      isHabitCompleted,
      getDayStats,
      getOverallStreak,
      getHabitStreak,
      getHabitBestStreak,
      getHabit30DayRate,
      toggleCheckin,
      incrementHabit,
      toggleSkipHabit,
      upsertHabit,
      deleteHabit,
      toggleTheme,
      toggleHaptics,
      setLanguage,
      setReminderTime,
      resetSampleData,
    }),
    [
      state,
      hydrated,
      theme,
      selectedDateKey,
      toastMessage,
      showToast,
      celebration,
      dismissCelebration,
      getScheduledHabitsForDate,
      getLog,
      isHabitCompleted,
      getDayStats,
      getOverallStreak,
      getHabitStreak,
      getHabitBestStreak,
      getHabit30DayRate,
      toggleCheckin,
      incrementHabit,
      toggleSkipHabit,
      upsertHabit,
      deleteHabit,
      toggleTheme,
      toggleHaptics,
      setLanguage,
      setReminderTime,
      resetSampleData,
    ]
  );

  return <KoraContext.Provider value={value}>{children}</KoraContext.Provider>;
};

export function useKora(): KoraContextValue {
  const ctx = useContext(KoraContext);
  if (!ctx) throw new Error('useKora must be used inside KoraProvider');
  return ctx;
}

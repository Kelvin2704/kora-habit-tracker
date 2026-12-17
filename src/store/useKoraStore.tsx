import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState as NativeAppState } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  AppNotification,
  AppState,
  CelebrationEvent,
  DayStats,
  FocusGoal,
  Habit,
  HabitLog,
  HabitTemplate,
  Language,
  NotificationKind,
  UserProfile,
} from '../types/habit';
import { createInitialAppState, templateToHabit } from '../data/templates';
import { koraRepository } from '../storage/koraRepository';
import { getThemePalette, ThemePalette } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import {
  addDays,
  getNowTimeStr,
  getToday,
  getTodayKey,
  isFutureDate,
  isPastDate,
  parseDateKey,
  toDateKey,
} from '../utils/dates';
import {
  applyHabitSlotAction,
  getHabitLockedUntil,
  getHabitSlots,
  getHabitReminderTimes,
  getNextUpcomingReminder,
  getSlotValue,
  isHabitLogComplete,
  requestSystemNotificationPermission,
  sendSystemNotification,
  UpcomingReminder,
} from '../utils/schedule';

export interface OnboardingPayload {
  name: string;
  focusGoal: FocusGoal;
  reminderTime: string;
  language: Language;
  selectedTemplates: HabitTemplate[];
}

interface KoraContextValue {
  state: AppState;
  hydrated: boolean;
  theme: ThemePalette;
  activeHabits: Habit[];
  archivedHabits: Habit[];
  unreadNotifications: number;
  nextReminder: UpcomingReminder | null;
  selectedDateKey: string;
  nowTime: string;
  setSelectedDateKey: (dateKey: string) => void;
  toastMessage: string | null;
  quickCompletionName: string | null;
  undoQuickCompletion: () => void;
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
  toggleCheckin: (habitId: string, source?: 'timeline') => void;
  incrementHabit: (habitId: string, delta?: number) => void;
  changeHabitSlot: (habitId: string, time: string, action: 'toggle' | 1 | -1) => void;
  toggleSkipHabit: (habitId: string) => void;
  upsertHabit: (habit: Omit<Habit, 'id'> & { id?: string }) => void;
  addHabitFromTemplate: (tpl: HabitTemplate) => void;
  archiveHabit: (habitId: string) => void;
  restoreHabit: (habitId: string) => void;
  deleteHabit: (habitId: string) => void;
  completeOnboarding: (payload: OnboardingPayload) => void;
  replayOnboarding: () => void;
  updateProfile: (partial: Partial<Pick<UserProfile, 'name' | 'focusGoal'>>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  toggleTheme: () => void;
  toggleLiquidGlass: () => void;
  toggleNotifications: () => void;
  triggerTestReminder: () => void;
  toggleHaptics: () => void;
  setLanguage: (lang: Language) => void;
  setReminderTime: (time: string) => void;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => boolean;
  clearAllData: () => void;
}

const KoraContext = createContext<KoraContextValue | null>(null);

function getHabitCreatedKey(habit: Habit, fallback?: string): string {
  return habit.createdAt || fallback || getTodayKey();
}

function isHabitActiveOnDate(
  habit: Habit,
  dateKey: string,
  fallbackCreatedAt?: string
): boolean {
  if (habit.archived) return false;
  const createdKey = getHabitCreatedKey(habit, fallbackCreatedAt);
  if (dateKey < createdKey) return false;
  const dow = parseDateKey(dateKey).getDay();
  return habit.days.includes(dow);
}

function computeDayStats(state: AppState, dateKey: string): DayStats {
  const scheduled = state.habits.filter((h) =>
    isHabitActiveOnDate(h, dateKey, state.profile.createdAt)
  );
  let completed = 0;
  let skipped = 0;
  scheduled.forEach((h) => {
    const log = state.logs[dateKey]?.[h.id] ?? { value: 0, skipped: false };
    if (log.skipped) skipped++;
    else if (isHabitLogComplete(h, log)) completed++;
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
  const active = state.habits.filter((h) => !h.archived);
  if (active.length === 0) return 0;

  const earliestCreated = active.reduce((min, h) => {
    const k = getHabitCreatedKey(h, state.profile.createdAt);
    return k < min ? k : min;
  }, todayKey);

  const todayStats = computeDayStats(state, todayKey);
  const startOffset = todayStats.pct >= 80 && todayStats.total > 0 ? 0 : 1;
  let streak = 0;
  for (let i = startOffset; i < 60; i++) {
    const key = toDateKey(addDays(today, -i));
    if (key < earliestCreated) break;
    const stats = computeDayStats(state, key);
    if (stats.total === 0) continue;
    if (stats.pct >= 60 && stats.completed > 0) streak++;
    else break;
  }
  return streak;
}

function computeHabitStreak(state: AppState, habit: Habit): number {
  const today = getToday();
  const todayKey = toDateKey(today);
  const createdKey = getHabitCreatedKey(habit, state.profile.createdAt);
  const todayLog = state.logs[todayKey]?.[habit.id] ?? { value: 0, skipped: false };
  const startOffset =
    isHabitLogComplete(habit, todayLog) || todayLog.skipped ? 0 : 1;
  let streak = 0;
  for (let i = startOffset; i < 60; i++) {
    const d = addDays(today, -i);
    const key = toDateKey(d);
    if (key < createdKey) break;
    if (!habit.days.includes(d.getDay())) continue;
    const log = state.logs[key]?.[habit.id] ?? { value: 0, skipped: false };
    if (isHabitLogComplete(habit, log) || log.skipped) streak++;
    else break;
  }
  return streak;
}

function makeNotif(
  kind: NotificationKind,
  title: string,
  body: string
): AppNotification {
  return {
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    title,
    body,
    createdAt: new Date().toISOString(),
    read: false,
  };
}

export const KoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => createInitialAppState());
  const [hydrated, setHydrated] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getTodayKey());
  const [nowTime, setNowTime] = useState(getNowTimeStr);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);
  const [quickCompletion, setQuickCompletion] = useState<{
    dateKey: string;
    habitId: string;
    previousLog: HabitLog;
    completedLog: HabitLog;
    notificationId?: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    koraRepository
      .load()
      .then((loaded) => {
        if (!mounted) return;
        if (loaded) {
          setState(loaded);
        }
      })
      .finally(() => {
        if (mounted) setHydrated(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      setNowTime(getNowTimeStr());
      timer = setTimeout(tick, 60000 - (Date.now() % 60000));
    };
    tick();
    const subscription = NativeAppState.addEventListener('change', (status) => {
      if (status === 'active') tick();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  const persist = useCallback((next: AppState) => {
    setState(next);
    koraRepository.save(next);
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

  const isStreakCelebration = celebration?.kind === 'streak';
  useEffect(() => {
    if (!quickCompletion || isStreakCelebration) return;
    const timer = setTimeout(() => setQuickCompletion(null), 7000);
    return () => clearTimeout(timer);
  }, [quickCompletion, isStreakCelebration]);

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

  const activeHabits = useMemo(
    () => state.habits.filter((h) => !h.archived),
    [state.habits]
  );

  const archivedHabits = useMemo(
    () => state.habits.filter((h) => Boolean(h.archived)),
    [state.habits]
  );

  const unreadNotifications = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const getScheduledHabitsForDate = useCallback(
    (dateKey: string) => {
      return state.habits
        .filter((h) => isHabitActiveOnDate(h, dateKey, state.profile.createdAt))
        .sort((a, b) => (a.time || '08:00').localeCompare(b.time || '08:00'));
    },
    [state.habits, state.profile.createdAt]
  );

  const getLog = useCallback(
    (dateKey: string, habitId: string): HabitLog => {
      return state.logs[dateKey]?.[habitId] ?? { value: 0, skipped: false };
    },
    [state.logs]
  );

  const isHabitCompleted = useCallback((habit: Habit, log: HabitLog) => {
    return isHabitLogComplete(habit, log);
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
      const createdKey = getHabitCreatedKey(habit, state.profile.createdAt);
      let best = 0;
      let cur = 0;
      for (let i = 29; i >= 0; i--) {
        const d = addDays(today, -i);
        const key = toDateKey(d);
        if (key < createdKey) continue;
        if (!habit.days.includes(d.getDay())) continue;
        const log = state.logs[key]?.[habit.id] ?? { value: 0, skipped: false };
        if (isHabitLogComplete(habit, log) || log.skipped) {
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

  // Real-data accurate consistency rate: respects habit.createdAt within last 30 days
  const getHabit30DayRate = useCallback(
    (habit: Habit) => {
      const today = getToday();
      const createdKey = habit.createdAt || state.profile.createdAt || getTodayKey();
      let scheduled = 0;
      let completed = 0;
      for (let i = 29; i >= 0; i--) {
        const d = addDays(today, -i);
        const key = toDateKey(d);
        if (key < createdKey) continue;
        if (!habit.days.includes(d.getDay())) continue;
        const log = state.logs[key]?.[habit.id] ?? { value: 0, skipped: false };
        if (log.skipped) continue;
        scheduled++;
        if (isHabitLogComplete(habit, log)) completed++;
      }
      return scheduled === 0 ? 0 : Math.round((completed / scheduled) * 100);
    },
    [state.logs, state.profile.createdAt]
  );

  const maybeCelebrateAndNotify = useCallback(
    (
      habit: Habit,
      nextState: AppState,
      prevStreak: number,
      prevDayPct: number
    ): AppState => {
      const dict = getDict(nextState.settings.language);
      const newStreak = computeOverallStreak(nextState);
      const newStats = computeDayStats(nextState, selectedDateKey);
      const reachedFullDay =
        newStats.total > 0 && newStats.pct === 100 && prevDayPct < 100;
      const extendedStreak =
        selectedDateKey === getTodayKey() && newStreak > prevStreak;

      let updatedState = nextState;

      if (reachedFullDay || extendedStreak) {
        triggerHaptic('success');
        const streakVal = Math.max(1, newStreak);
        setCelebration({
          kind: 'streak',
          streakCount: streakVal,
          isFullDay: reachedFullDay,
          habitName: habit.name,
        });
        const notif = reachedFullDay
          ? makeNotif(
              'milestone',
              dict.notifFullDayTitle,
              dict.notifFullDayBody(streakVal)
            )
          : makeNotif(
              'streak',
              dict.notifStreakTitle(streakVal),
              dict.notifStreakBody(habit.name)
            );
        updatedState = {
          ...nextState,
          notifications: [notif, ...nextState.notifications].slice(0, 30),
        };
      } else {
        triggerHaptic('heavy');
        setCelebration({
          kind: 'habit',
          habit,
          habitStreak: computeHabitStreak(nextState, habit),
        });
      }

      return updatedState;
    },
    [selectedDateKey, triggerHaptic]
  );

  const toggleCheckin = useCallback(
    (habitId: string, source?: 'timeline') => {
      const dict = getDict(state.settings.language);
      if (isFutureDate(selectedDateKey)) {
        showToast(dict.toastFuture);
        return;
      }
      if (isPastDate(selectedDateKey)) {
        showToast(dict.toastPast);
        return;
      }
      const habit = state.habits.find((h) => h.id === habitId);
      if (!habit || getHabitSlots(habit).length > 0) return;
      const lockedUntil = getHabitLockedUntil(habit, getNowTimeStr());
      if (lockedUntil) {
        showToast(dict.habitOpensAt(lockedUntil));
        return;
      }

      const current = state.logs[selectedDateKey]?.[habitId] ?? {
        value: 0,
        skipped: false,
      };
      const prevStreak = computeOverallStreak(state);
      const prevDayPct = computeDayStats(state, selectedDateKey).pct;
      const completingNow = current.skipped || current.value < habit.target;
      const isQuickCompletion = source === 'timeline' && habit.type === 'counter';
      if (isQuickCompletion && !completingNow) return;

      const updatedLog = {
        value: completingNow ? habit.target : 0,
        skipped: false,
        updatedAt: new Date().toISOString(),
      };

      const nextLogs = {
        ...state.logs,
        [selectedDateKey]: {
          ...(state.logs[selectedDateKey] ?? {}),
          [habitId]: updatedLog,
        },
      };
      let nextState: AppState = { ...state, logs: nextLogs };

      if (completingNow) {
        nextState = maybeCelebrateAndNotify(habit, nextState, prevStreak, prevDayPct);
        if (isQuickCompletion) {
          setQuickCompletion({
            dateKey: selectedDateKey,
            habitId,
            previousLog: current,
            completedLog: updatedLog,
            notificationId:
              nextState.notifications !== state.notifications
                ? nextState.notifications[0]?.id
                : undefined,
          });
        }
      } else {
        triggerHaptic('light');
      }
      persist(nextState);
    },
    [state, selectedDateKey, persist, maybeCelebrateAndNotify, showToast, triggerHaptic]
  );

  const quickCompletionHabit =
    quickCompletion &&
    quickCompletion.dateKey === selectedDateKey &&
    quickCompletion.dateKey === getTodayKey() &&
    state.logs[quickCompletion.dateKey]?.[quickCompletion.habitId] ===
      quickCompletion.completedLog
      ? state.habits.find((habit) => habit.id === quickCompletion.habitId && !habit.archived)
      : undefined;
  const quickCompletionName = quickCompletionHabit?.name ?? null;

  const undoQuickCompletion = useCallback(() => {
    if (!quickCompletion || !quickCompletionHabit || quickCompletion.dateKey !== getTodayKey()) return;
    const { dateKey, habitId, previousLog, notificationId } = quickCompletion;
    persist({
      ...state,
      logs: {
        ...state.logs,
        [dateKey]: { ...state.logs[dateKey], [habitId]: previousLog },
      },
      notifications: notificationId
        ? state.notifications.filter((notification) => notification.id !== notificationId)
        : state.notifications,
    });
    setQuickCompletion(null);
    setCelebration((event) =>
      event?.kind === 'habit' && event.habit?.id === habitId ? null : event
    );
    triggerHaptic('light');
  }, [quickCompletion, quickCompletionHabit, state, persist, triggerHaptic]);

  const incrementHabit = useCallback(
    (habitId: string, delta = 1) => {
      const dict = getDict(state.settings.language);
      if (isFutureDate(selectedDateKey)) {
        showToast(dict.toastFuture);
        return;
      }
      if (isPastDate(selectedDateKey)) {
        showToast(dict.toastPast);
        return;
      }
      const habit = state.habits.find((h) => h.id === habitId);
      if (!habit || getHabitSlots(habit).length > 0) return;
      const lockedUntil = getHabitLockedUntil(habit, getNowTimeStr());
      if (lockedUntil) {
        showToast(dict.habitOpensAt(lockedUntil));
        return;
      }

      const current = state.logs[selectedDateKey]?.[habitId] ?? {
        value: 0,
        skipped: false,
      };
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
          [habitId]: {
            value: nextVal,
            skipped: false,
            updatedAt: new Date().toISOString(),
          },
        },
      };
      let nextState: AppState = { ...state, logs: nextLogs };

      if (!wasDone && nextVal >= habit.target) {
        nextState = maybeCelebrateAndNotify(habit, nextState, prevStreak, prevDayPct);
      } else {
        triggerHaptic('light');
      }
      persist(nextState);
    },
    [state, selectedDateKey, persist, maybeCelebrateAndNotify, showToast, triggerHaptic]
  );

  const changeHabitSlot = useCallback(
    (habitId: string, time: string, action: 'toggle' | 1 | -1) => {
      if (selectedDateKey !== getTodayKey()) return;
      const habit = state.habits.find((item) => item.id === habitId && !item.archived);
      if (!habit) return;
      const slots = getHabitSlots(habit);
      if (!slots.some((slot) => slot.time === time)) return;
      const lockedUntil = getHabitLockedUntil(habit, getNowTimeStr(), time);
      if (lockedUntil) {
        showToast(getDict(state.settings.language).habitOpensAt(lockedUntil));
        return;
      }
      const dayLogs = state.logs[selectedDateKey] ?? {};
      const current = dayLogs[habitId] ?? { value: 0, skipped: false };
      const updated = applyHabitSlotAction(current, slots, time, action);
      if (updated === current) return;
      let nextState = {
        ...state,
        logs: {
          ...state.logs,
          [selectedDateKey]: {
            ...dayLogs,
            [habitId]: { ...updated, updatedAt: new Date().toISOString() },
          },
        },
      };
      const goal = updated.slotGoal ?? habit.target;
      if (current.value < goal && isHabitLogComplete(habit, updated)) {
        nextState = maybeCelebrateAndNotify(
          habit,
          nextState,
          computeOverallStreak(state),
          computeDayStats(state, selectedDateKey).pct
        );
      } else {
        triggerHaptic('light');
      }
      persist(nextState);
    },
    [selectedDateKey, state, persist, maybeCelebrateAndNotify, triggerHaptic, showToast]
  );

  const toggleSkipHabit = useCallback(
    (habitId: string) => {
      const dict = getDict(state.settings.language);
      if (isFutureDate(selectedDateKey)) {
        showToast(dict.toastFuture);
        return;
      }
      if (isPastDate(selectedDateKey)) {
        showToast(dict.toastPast);
        return;
      }
      const current = state.logs[selectedDateKey]?.[habitId] ?? {
        value: 0,
        skipped: false,
      };
      const nextSkip = !current.skipped;
      const nextLogs = {
        ...state.logs,
        [selectedDateKey]: {
          ...(state.logs[selectedDateKey] ?? {}),
          [habitId]: {
            value: 0,
            skipped: nextSkip,
            updatedAt: new Date().toISOString(),
          },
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
        const created: Habit = {
          ...input,
          id: `h_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          createdAt: getTodayKey(),
          archived: false,
        };
        nextHabits = [...state.habits, created];
        showToast(dict.toastCreated);
      }
      persist({ ...state, habits: nextHabits });
      triggerHaptic('light');
    },
    [state, persist, showToast, triggerHaptic]
  );

  const addHabitFromTemplate = useCallback(
    (tpl: HabitTemplate) => {
      const dict = getDict(state.settings.language);
      const created = templateToHabit(tpl, state.settings.language);
      persist({ ...state, habits: [...state.habits, created] });
      triggerHaptic('light');
      showToast(dict.toastCreated);
    },
    [state, persist, showToast, triggerHaptic]
  );

  const archiveHabit = useCallback(
    (habitId: string) => {
      const dict = getDict(state.settings.language);
      persist({
        ...state,
        habits: state.habits.map((h) =>
          h.id === habitId ? { ...h, archived: true } : h
        ),
      });
      triggerHaptic('light');
      showToast(dict.toastArchived);
    },
    [state, persist, showToast, triggerHaptic]
  );

  const restoreHabit = useCallback(
    (habitId: string) => {
      const dict = getDict(state.settings.language);
      persist({
        ...state,
        habits: state.habits.map((h) =>
          h.id === habitId ? { ...h, archived: false } : h
        ),
      });
      triggerHaptic('light');
      showToast(dict.toastRestored);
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

  const completeOnboarding = useCallback(
    (payload: OnboardingPayload) => {
      const dict = getDict(payload.language);
      const trimmedName = payload.name.trim();
      const existingTemplateIds = new Set(
        state.habits.map((h) => h.templateId).filter(Boolean)
      );
      const newHabits = payload.selectedTemplates
        .filter((tpl) => !existingTemplateIds.has(tpl.templateId))
        .map((tpl, idx) => templateToHabit(tpl, payload.language, idx));

      const welcomeNotif = makeNotif(
        'welcome',
        dict.notifWelcomeTitle(trimmedName),
        dict.notifWelcomeBody(state.habits.length + newHabits.length)
      );
      const reminderNotif = makeNotif(
        'reminder',
        dict.notifReminderSetTitle,
        dict.notifReminderSetBody(payload.reminderTime || '08:00')
      );

      const nextState: AppState = {
        ...state,
        profile: {
          ...state.profile,
          name: trimmedName,
          focusGoal: payload.focusGoal,
          onboardingCompleted: true,
          createdAt: state.profile.createdAt || getTodayKey(),
        },
        habits: [...state.habits, ...newHabits],
        notifications: [welcomeNotif, reminderNotif, ...state.notifications].slice(0, 30),
        settings: {
          ...state.settings,
          language: payload.language,
          reminderTime: payload.reminderTime || '08:00',
        },
      };
      persist(nextState);
      setSelectedDateKey(getTodayKey());
      triggerHaptic('success');
    },
    [state, persist, triggerHaptic]
  );

  const replayOnboarding = useCallback(() => {
    persist({
      ...state,
      profile: { ...state.profile, onboardingCompleted: false },
    });
  }, [state, persist]);

  const updateProfile = useCallback(
    (partial: Partial<Pick<UserProfile, 'name' | 'focusGoal'>>) => {
      const dict = getDict(state.settings.language);
      persist({
        ...state,
        profile: {
          ...state.profile,
          ...partial,
          name:
            partial.name !== undefined ? partial.name.trim() : state.profile.name,
        },
      });
      triggerHaptic('light');
      showToast(dict.toastProfileSaved);
    },
    [state, persist, showToast, triggerHaptic]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      persist({
        ...state,
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        ),
      });
    },
    [state, persist]
  );

  const markAllNotificationsRead = useCallback(() => {
    persist({
      ...state,
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    });
    triggerHaptic('light');
  }, [state, persist, triggerHaptic]);

  const clearNotifications = useCallback(() => {
    persist({ ...state, notifications: [] });
    triggerHaptic('light');
  }, [state, persist, triggerHaptic]);

  const toggleTheme = useCallback(() => {
    persist({
      ...state,
      settings: { ...state.settings, darkMode: !state.settings.darkMode },
    });
    triggerHaptic('light');
  }, [state, persist, triggerHaptic]);

  const toggleLiquidGlass = useCallback(() => {
    persist({
      ...state,
      settings: { ...state.settings, liquidGlass: !state.settings.liquidGlass },
    });
    triggerHaptic('light');
  }, [state, persist, triggerHaptic]);

  const toggleNotifications = useCallback(() => {
    const dict = getDict(state.settings.language);
    const next = !state.settings.notificationsEnabled;
    persist({
      ...state,
      settings: { ...state.settings, notificationsEnabled: next },
    });
    if (next) {
      requestSystemNotificationPermission().catch(() => {});
      showToast(dict.toastNotifOn);
    } else {
      showToast(dict.toastNotifOff);
    }
    triggerHaptic('light');
  }, [state, persist, showToast, triggerHaptic]);

  const firedRemindersRef = useRef<Set<string>>(new Set());
  const stateRef = useRef(state);
  stateRef.current = state;

  const nextReminder = useMemo(() => {
    const todayKey = getTodayKey();
    const todayScheduled = state.habits.filter((h) =>
      isHabitActiveOnDate(h, todayKey, state.profile.createdAt)
    );
    return getNextUpcomingReminder(
      todayScheduled,
      state.logs,
      todayKey,
      getNowTimeStr()
    );
  }, [state.habits, state.logs, state.profile.createdAt]);

  const triggerTestReminder = useCallback(() => {
    const dict = getDict(state.settings.language);
    const todayKey = getTodayKey();
    const nowStr = getNowTimeStr();
    const sample = nextReminder;
    const targetHabit = sample?.habit ?? activeHabits[0];
    const slotLabel = sample?.time ?? nowStr;

    const title = targetHabit
      ? dict.notifDueTitle(targetHabit.name)
      : dict.notifReminderSetTitle;
    const detail = targetHabit
      ? targetHabit.type === 'counter'
        ? `${getLog(todayKey, targetHabit.id).value}/${targetHabit.target} ${targetHabit.unit}`
        : `${targetHabit.duration} ${dict.minUnit}`
      : '';
    const body = targetHabit
      ? dict.notifDueBody(slotLabel, detail)
      : dict.notifReminderSetBody(state.settings.reminderTime);

    const notif = makeNotif('reminder', title, body);
    persist({
      ...state,
      notifications: [notif, ...state.notifications].slice(0, 30),
    });
    sendSystemNotification(title, body);
    triggerHaptic('heavy');
    showToast(
      targetHabit ? dict.toastDueReminder(targetHabit.name, slotLabel) : title
    );
  }, [
    state,
    nextReminder,
    activeHabits,
    getLog,
    persist,
    triggerHaptic,
    showToast,
  ]);

  // Live Foreground Reminder Scheduler (checks every 15s when reminders are ON)
  useEffect(() => {
    if (!hydrated || !state.profile.onboardingCompleted) return;
    if (!state.settings.notificationsEnabled) return;

    const checkDueReminders = () => {
      const cur = stateRef.current;
      if (!cur.settings.notificationsEnabled) return;
      const todayKey = getTodayKey();
      const nowStr = getNowTimeStr();
      const dict = getDict(cur.settings.language);

      const scheduledToday = cur.habits.filter((h) =>
        isHabitActiveOnDate(h, todayKey, cur.profile.createdAt)
      );

      const dueNotifs: AppNotification[] = [];
      let toastMsg: string | null = null;

      scheduledToday.forEach((h) => {
        const log = cur.logs[todayKey]?.[h.id] ?? { value: 0, skipped: false };
        if (log.skipped || isHabitLogComplete(h, log)) return;

        const slots = getHabitReminderTimes(h);
        const completedSlots = new Set(
          getHabitSlots(h)
            .filter((item) => getSlotValue(log, item) >= item.target)
            .map((item) => item.time)
        );
        slots.forEach((slot) => {
          if (slot !== nowStr || completedSlots.has(slot)) return;
          const fireKey = `${todayKey}:${h.id}:${slot}`;
          if (firedRemindersRef.current.has(fireKey)) return;
          firedRemindersRef.current.add(fireKey);

          const detail =
            h.type === 'counter'
              ? `${log.value}/${h.target} ${h.unit}`
              : `${h.duration} ${dict.minUnit}`;
          const title = dict.notifDueTitle(h.name);
          const body = dict.notifDueBody(slot, detail);

          dueNotifs.push(makeNotif('reminder', title, body));
          sendSystemNotification(title, body);
          if (!toastMsg) {
            toastMsg = dict.toastDueReminder(h.name, slot);
          }
        });
      });

      if (dueNotifs.length > 0) {
        const updated: AppState = {
          ...cur,
          notifications: [...dueNotifs, ...cur.notifications].slice(0, 30),
        };
        persist(updated);
        triggerHaptic('heavy');
        if (toastMsg) showToast(toastMsg);
      }
    };

    checkDueReminders();
    const id = setInterval(checkDueReminders, 15000);
    return () => clearInterval(id);
  }, [
    hydrated,
    state.profile.onboardingCompleted,
    state.settings.notificationsEnabled,
    persist,
    triggerHaptic,
    showToast,
  ]);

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

  const exportBackupJson = useCallback(() => {
    return koraRepository.exportJson(state);
  }, [state]);

  const importBackupJson = useCallback(
    (raw: string): boolean => {
      const dict = getDict(state.settings.language);
      const parsed = koraRepository.parseBackupJson(raw);
      if (!parsed) {
        showToast(dict.toastBackupInvalid);
        return false;
      }
      persist(parsed);
      setSelectedDateKey(getTodayKey());
      triggerHaptic('success');
      showToast(dict.toastBackupImported);
      return true;
    },
    [state.settings.language, persist, showToast, triggerHaptic]
  );

  const clearAllData = useCallback(() => {
    const lang = state.settings.language;
    const dark = state.settings.darkMode;
    const glass = state.settings.liquidGlass;
    const dict = getDict(lang);
    koraRepository.clear();
    const fresh = createInitialAppState();
    fresh.settings.language = lang;
    fresh.settings.darkMode = dark;
    fresh.settings.liquidGlass = glass;
    persist(fresh);
    setSelectedDateKey(getTodayKey());
    triggerHaptic('light');
    showToast(dict.toastCleared);
  }, [
    state.settings.language,
    state.settings.darkMode,
    state.settings.liquidGlass,
    persist,
    showToast,
    triggerHaptic,
  ]);

  const theme = useMemo(
    () => getThemePalette(state.settings.darkMode, state.settings.liquidGlass),
    [state.settings.darkMode, state.settings.liquidGlass]
  );

  const value = useMemo<KoraContextValue>(
    () => ({
      state,
      hydrated,
      theme,
      activeHabits,
      archivedHabits,
      unreadNotifications,
      nextReminder,
      selectedDateKey,
      nowTime,
      setSelectedDateKey,
      toastMessage,
      quickCompletionName,
      undoQuickCompletion,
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
      changeHabitSlot,
      toggleSkipHabit,
      upsertHabit,
      addHabitFromTemplate,
      archiveHabit,
      restoreHabit,
      deleteHabit,
      completeOnboarding,
      replayOnboarding,
      updateProfile,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      toggleTheme,
      toggleLiquidGlass,
      toggleNotifications,
      triggerTestReminder,
      toggleHaptics,
      setLanguage,
      setReminderTime,
      exportBackupJson,
      importBackupJson,
      clearAllData,
    }),
    [
      state,
      hydrated,
      theme,
      activeHabits,
      archivedHabits,
      unreadNotifications,
      nextReminder,
      selectedDateKey,
      nowTime,
      toastMessage,
      quickCompletionName,
      undoQuickCompletion,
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
      changeHabitSlot,
      toggleSkipHabit,
      upsertHabit,
      addHabitFromTemplate,
      archiveHabit,
      restoreHabit,
      deleteHabit,
      completeOnboarding,
      replayOnboarding,
      updateProfile,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      toggleTheme,
      toggleLiquidGlass,
      toggleNotifications,
      triggerTestReminder,
      toggleHaptics,
      setLanguage,
      setReminderTime,
      exportBackupJson,
      importBackupJson,
      clearAllData,
    ]
  );

  return <KoraContext.Provider value={value}>{children}</KoraContext.Provider>;
};

export function useKora(): KoraContextValue {
  const ctx = useContext(KoraContext);
  if (!ctx) throw new Error('useKora must be used inside KoraProvider');
  return ctx;
}

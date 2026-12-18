import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState as NativeAppState, Platform, Share, useColorScheme } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  AccountPromptTrigger,
  AppNotification,
  AppState,
  CelebrationEvent,
  DayStats,
  FocusGoal,
  GUEST_HABIT_LIMIT,
  Habit,
  HabitLog,
  HabitTemplate,
  Language,
  NotificationKind,
  ThemeMode,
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
import { buildHabitsCalendarIcs } from '../utils/calendarExport';
import { supabase } from '../lib/supabase';
import {
  CloudSyncMode,
  deleteHabitFromCloud,
  pushHabitToCloud,
  pushLogToCloud,
  pushProfileSettingsToCloud,
  signInWithEmailPassword,
  signInWithGoogleIdToken,
  signInWithGoogleOAuth,
  signOutSupabase,
  signUpWithEmailPassword,
  syncLocalToCloud,
} from '../lib/cloudSync';
import {
  disableWebPushForBrowser,
  enableWebPushForBrowser,
  getWebPushStatus,
  sendBackgroundPushTest,
  syncWebPushSchedule,
  WebPushStateStatus,
} from '../lib/webPush';

export interface OnboardingPayload {
  name: string;
  focusGoal: FocusGoal;
  reminderTime: string;
  language: Language;
  selectedTemplates: HabitTemplate[];
}

export interface CloudSyncChoiceState {
  userId: string;
  email?: string;
  fallbackName?: string;
  fallbackAvatarUrl?: string;
  remoteDisplayName: string;
  remoteHabitCount: number;
  guestHabitCount: number;
}

interface KoraContextValue {
  state: AppState;
  hydrated: boolean;
  theme: ThemePalette;
  activeHabits: Habit[];
  archivedHabits: Habit[];
  unreadNotifications: number;
  nextReminder: UpcomingReminder | null;
  isGuestMode: boolean;
  guestHabitLimit: number;
  canCreateMoreHabits: boolean;
  accountPromptTrigger: AccountPromptTrigger | null;
  requestAccountPrompt: (trigger: AccountPromptTrigger, force?: boolean) => void;
  dismissAccountPrompt: (cooldownDays?: number) => void;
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
  updateProfile: (
    partial: Partial<Pick<UserProfile, 'name' | 'focusGoal' | 'avatarUrl' | 'bio'>>
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  toggleLiquidGlass: () => void;
  toggleNotifications: () => void;
  triggerTestReminder: () => void;
  toggleHaptics: () => void;
  setLanguage: (lang: Language) => void;
  setReminderTime: (time: string) => void;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => boolean;
  exportCalendarIcs: () => void;
  clearAllData: () => void;
  isSyncingCloud: boolean;
  cloudSyncChoice: CloudSyncChoiceState | null;
  resolveCloudSyncChoice: (choice: 'cloud_only' | 'merge_guest') => Promise<void>;
  webPushStatus: WebPushStateStatus;
  syncNowWithCloud: () => Promise<void>;
  signInGoogle: () => Promise<{ error?: string }>;
  signInGoogleToken: (token: string, nonce?: string) => Promise<{ error?: string }>;
  signInEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpEmail: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<{ needsConfirmation?: boolean; error?: string }>;
  signOutAccount: () => Promise<void>;
  enableBackgroundPush: () => Promise<void>;
  disableBackgroundPush: () => Promise<void>;
  testBackgroundPush: () => Promise<void>;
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

function mergeFiredReminderKeys(
  existing: Record<string, string[]> | undefined,
  dateKey: string,
  newKeys: string[]
): Record<string, string[]> {
  const merged = new Set([...(existing?.[dateKey] ?? []), ...newKeys]);
  const next: Record<string, string[]> = { ...(existing ?? {}), [dateKey]: [...merged] };
  return Object.fromEntries(
    Object.entries(next)
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 3)
  );
}

function collectPastSlotKeys(habits: Habit[], nowHHMM: string): string[] {
  const keys: string[] = [];
  habits.forEach((habit) => {
    getHabitReminderTimes(habit).forEach((slot) => {
      if (slot < nowHHMM) {
        keys.push(`${habit.id}:${slot}`);
      }
    });
  });
  return keys;
}

export const KoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => createInitialAppState());
  const systemScheme = useColorScheme();
  const [hydrated, setHydrated] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getTodayKey());
  const [nowTime, setNowTime] = useState(getNowTimeStr);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);
  const [accountPromptTrigger, setAccountPromptTrigger] =
    useState<AccountPromptTrigger | null>(null);
  const [cloudUser, setCloudUser] = useState<{
    id: string;
    email?: string;
    displayName?: string;
    avatarUrl?: string;
  } | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [cloudSyncChoice, setCloudSyncChoice] =
    useState<CloudSyncChoiceState | null>(null);
  const [webPushStatus, setWebPushStatus] = useState<WebPushStateStatus>('unsupported');
  const lastSyncedUserIdRef = useRef<string | null>(null);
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

  const isGuestMode = !state.guestAccount?.isSignedIn;
  const guestHabitLimit = GUEST_HABIT_LIMIT;

  const isPromptInCooldown = useCallback(
    (guestAccount: AppState['guestAccount']): boolean => {
      const until = guestAccount?.promptDismissedUntil;
      return Boolean(until && getTodayKey() < until);
    },
    []
  );

  const requestAccountPrompt = useCallback(
    (trigger: AccountPromptTrigger, force = false) => {
      const cur = stateRef.current;
      if (cur.guestAccount?.isSignedIn) return;
      if (!force) {
        if (isPromptInCooldown(cur.guestAccount)) return;
        if (cur.guestAccount?.seenTriggers?.includes(trigger)) return;
      }
      const nextSeen = cur.guestAccount?.seenTriggers?.includes(trigger)
        ? cur.guestAccount.seenTriggers
        : [...(cur.guestAccount?.seenTriggers ?? []), trigger];
      if (!force) {
        persist({
          ...cur,
          guestAccount: {
            ...(cur.guestAccount ?? {}),
            seenTriggers: nextSeen,
          },
        });
      }
      setAccountPromptTrigger(trigger);
    },
    [isPromptInCooldown, persist]
  );

  const dismissAccountPrompt = useCallback(
    (cooldownDays = 4) => {
      const cur = stateRef.current;
      const untilKey = toDateKey(addDays(new Date(), cooldownDays));
      setAccountPromptTrigger(null);
      persist({
        ...cur,
        guestAccount: {
          ...(cur.guestAccount ?? {}),
          promptDismissedUntil: untilKey,
        },
      });
    },
    [persist]
  );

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
  const canCreateMoreHabits = !isGuestMode || activeHabits.length < GUEST_HABIT_LIMIT;

  useEffect(() => {
    if (!hydrated || !state.profile.onboardingCompleted || !isGuestMode) return;
    if (celebration) return;
    if (computeOverallStreak(state) >= 3) {
      requestAccountPrompt('milestone_3_days');
    }
  }, [hydrated, state, isGuestMode, celebration, requestAccountPrompt]);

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

      const userName = nextState.profile.name;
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
              dict.notifFullDayTitle(userName),
              dict.notifFullDayBody(streakVal, userName)
            )
          : makeNotif(
              'streak',
              dict.notifStreakTitle(streakVal, userName),
              dict.notifStreakBody(habit.name, userName)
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
      if (cloudUser?.id) {
        pushLogToCloud(cloudUser.id, selectedDateKey, habitId, updatedLog);
      }
    },
    [state, selectedDateKey, cloudUser?.id, persist, maybeCelebrateAndNotify, showToast, triggerHaptic]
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
      if (cloudUser?.id) {
        pushLogToCloud(
          cloudUser.id,
          selectedDateKey,
          habitId,
          nextLogs[selectedDateKey][habitId]
        );
      }
    },
    [state, selectedDateKey, cloudUser?.id, persist, maybeCelebrateAndNotify, showToast, triggerHaptic]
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
      const nextLogs = {
        ...state.logs,
        [selectedDateKey]: {
          ...dayLogs,
          [habitId]: { ...updated, updatedAt: new Date().toISOString() },
        },
      };
      let nextState = {
        ...state,
        logs: nextLogs,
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
      if (cloudUser?.id) {
        pushLogToCloud(
          cloudUser.id,
          selectedDateKey,
          habitId,
          nextLogs[selectedDateKey][habitId]
        );
      }
    },
    [selectedDateKey, state, cloudUser?.id, persist, maybeCelebrateAndNotify, triggerHaptic, showToast]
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
      const targetHabitName = state.habits.find((h) => h.id === habitId)?.name ?? '';
      persist({ ...state, logs: nextLogs });
      triggerHaptic('light');
      showToast(
        nextSkip
          ? dict.toastRest(targetHabitName, state.profile.name)
          : dict.toastRestOff(targetHabitName, state.profile.name)
      );
      if (cloudUser?.id) {
        pushLogToCloud(cloudUser.id, selectedDateKey, habitId, nextLogs[selectedDateKey][habitId]);
      }
    },
    [state, selectedDateKey, cloudUser?.id, persist, showToast, triggerHaptic]
  );

  const upsertHabit = useCallback(
    (input: Omit<Habit, 'id'> & { id?: string }) => {
      const dict = getDict(state.settings.language);
      const todayKey = getTodayKey();
      const nowStr = getNowTimeStr();
      const currentActiveCount = state.habits.filter((h) => !h.archived).length;
      if (!input.id && isGuestMode && currentActiveCount >= GUEST_HABIT_LIMIT) {
        requestAccountPrompt('limit_5_habits', true);
        return;
      }
      let nextHabits: Habit[];
      let targetHabit: Habit;
      let existingVisibility: Habit['visibility'];
      if (input.id) {
        const existing = state.habits.find((h) => h.id === input.id);
        existingVisibility = existing?.visibility ?? 'private';
        targetHabit = existing
          ? {
              ...existing,
              ...input,
              id: input.id,
              syncStatus:
                existing.syncStatus === 'synced' ? 'pending' : existing.syncStatus ?? 'local',
            }
          : { ...input, id: input.id, syncStatus: 'local' };
        nextHabits = state.habits.map((h) =>
          h.id === input.id ? targetHabit : h
        );
        showToast(dict.toastUpdated);
      } else {
        targetHabit = {
          ...input,
          id: `h_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          createdAt: todayKey,
          archived: false,
          visibility: input.visibility ?? 'private',
          syncStatus: cloudUser?.id
            ? 'synced'
            : input.visibility === 'community'
            ? 'pending'
            : 'local',
        };
        nextHabits = [...state.habits, targetHabit];
        showToast(dict.toastCreated(targetHabit.name, state.profile.name));
      }
      const pastKeys = collectPastSlotKeys([targetHabit], nowStr);
      const firedReminderKeys =
        pastKeys.length > 0
          ? mergeFiredReminderKeys(state.firedReminderKeys, todayKey, pastKeys)
          : state.firedReminderKeys;
      persist({ ...state, habits: nextHabits, firedReminderKeys });
      triggerHaptic('light');
      if (cloudUser?.id) {
        pushHabitToCloud(cloudUser.id, { ...targetHabit, syncStatus: 'synced' });
      }

      const nextActiveCount = nextHabits.filter((h) => !h.archived).length;
      const switchedToCommunity =
        targetHabit.visibility === 'community' && existingVisibility !== 'community';
      if (isGuestMode) {
        if (switchedToCommunity) {
          requestAccountPrompt('community');
        } else if (!input.id && nextActiveCount >= 3) {
          requestAccountPrompt('milestone_3_habits');
        }
      }
    },
    [state, isGuestMode, persist, showToast, triggerHaptic, requestAccountPrompt]
  );

  const addHabitFromTemplate = useCallback(
    (tpl: HabitTemplate) => {
      const dict = getDict(state.settings.language);
      const currentActiveCount = state.habits.filter((h) => !h.archived).length;
      if (isGuestMode && currentActiveCount >= GUEST_HABIT_LIMIT) {
        requestAccountPrompt('limit_5_habits', true);
        return;
      }
      const todayKey = getTodayKey();
      const created = templateToHabit(tpl, state.settings.language);
      const pastKeys = collectPastSlotKeys([created], getNowTimeStr());
      const firedReminderKeys =
        pastKeys.length > 0
          ? mergeFiredReminderKeys(state.firedReminderKeys, todayKey, pastKeys)
          : state.firedReminderKeys;
      const nextHabits = [...state.habits, created];
      persist({ ...state, habits: nextHabits, firedReminderKeys });
      triggerHaptic('light');
      showToast(dict.toastCreated(created.name, state.profile.name));
      if (cloudUser?.id) {
        pushHabitToCloud(cloudUser.id, { ...created, syncStatus: 'synced' });
      }

      if (isGuestMode && nextHabits.filter((h) => !h.archived).length >= 3) {
        requestAccountPrompt('milestone_3_habits');
      }
    },
    [state, isGuestMode, persist, showToast, triggerHaptic, requestAccountPrompt]
  );

  const archiveHabit = useCallback(
    (habitId: string) => {
      const dict = getDict(state.settings.language);
      const targetHabit = state.habits.find((h) => h.id === habitId);
      const targetHabitName = targetHabit?.name ?? '';
      persist({
        ...state,
        habits: state.habits.map((h) =>
          h.id === habitId ? { ...h, archived: true } : h
        ),
      });
      triggerHaptic('light');
      showToast(dict.toastArchived(targetHabitName, state.profile.name));
      if (cloudUser?.id && targetHabit) {
        pushHabitToCloud(cloudUser.id, { ...targetHabit, archived: true, syncStatus: 'synced' });
      }
    },
    [state, cloudUser?.id, persist, showToast, triggerHaptic]
  );

  const restoreHabit = useCallback(
    (habitId: string) => {
      const dict = getDict(state.settings.language);
      const currentActiveCount = state.habits.filter((h) => !h.archived).length;
      if (isGuestMode && currentActiveCount >= GUEST_HABIT_LIMIT) {
        requestAccountPrompt('limit_5_habits', true);
        return;
      }
      const targetHabit = state.habits.find((h) => h.id === habitId);
      const targetHabitName = targetHabit?.name ?? '';
      persist({
        ...state,
        habits: state.habits.map((h) =>
          h.id === habitId ? { ...h, archived: false } : h
        ),
      });
      triggerHaptic('light');
      showToast(dict.toastRestored(targetHabitName, state.profile.name));
      if (cloudUser?.id && targetHabit) {
        pushHabitToCloud(cloudUser.id, { ...targetHabit, archived: false, syncStatus: 'synced' });
      }
    },
    [state, isGuestMode, cloudUser?.id, persist, showToast, triggerHaptic, requestAccountPrompt]
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      const dict = getDict(state.settings.language);
      const targetHabitName = state.habits.find((h) => h.id === habitId)?.name ?? '';
      persist({ ...state, habits: state.habits.filter((h) => h.id !== habitId) });
      triggerHaptic('light');
      showToast(dict.toastDeleted(targetHabitName, state.profile.name));
      if (cloudUser?.id) {
        deleteHabitFromCloud(cloudUser.id, habitId);
      }
    },
    [state, cloudUser?.id, persist, showToast, triggerHaptic]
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

      const todayKey = getTodayKey();
      const pastKeys = collectPastSlotKeys(newHabits, getNowTimeStr());
      const firedReminderKeys =
        pastKeys.length > 0
          ? mergeFiredReminderKeys(state.firedReminderKeys, todayKey, pastKeys)
          : state.firedReminderKeys;

      const nextState: AppState = {
        ...state,
        profile: {
          ...state.profile,
          name: trimmedName,
          focusGoal: payload.focusGoal,
          onboardingCompleted: true,
          createdAt: state.profile.createdAt || todayKey,
        },
        habits: [...state.habits, ...newHabits],
        notifications: [welcomeNotif, reminderNotif, ...state.notifications].slice(0, 30),
        firedReminderKeys,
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
    (
      partial: Partial<Pick<UserProfile, 'name' | 'focusGoal' | 'avatarUrl' | 'bio'>>
    ) => {
      const dict = getDict(state.settings.language);
      const nextState: AppState = {
        ...state,
        profile: {
          ...state.profile,
          ...partial,
          name:
            partial.name !== undefined ? partial.name.trim() : state.profile.name,
          bio:
            partial.bio !== undefined ? partial.bio.trim() : state.profile.bio,
        },
      };
      persist(nextState);
      triggerHaptic('light');
      showToast(dict.toastProfileSaved);
      if (cloudUser?.id) {
        pushProfileSettingsToCloud(cloudUser.id, nextState);
      }
    },
    [state, cloudUser?.id, persist, showToast, triggerHaptic]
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

  const setThemeMode = useCallback(
    (themeMode: ThemeMode) => {
      const darkMode =
        themeMode === 'dark' ? true : themeMode === 'light' ? false : systemScheme === 'dark';
      persist({
        ...state,
        settings: { ...state.settings, themeMode, darkMode },
      });
      triggerHaptic('light');
    },
    [state, systemScheme, persist, triggerHaptic]
  );

  const toggleTheme = useCallback(() => {
    const nextDark = !state.settings.darkMode;
    persist({
      ...state,
      settings: {
        ...state.settings,
        themeMode: nextDark ? 'dark' : 'light',
        darkMode: nextDark,
      },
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
      nowTime
    );
  }, [state.habits, state.logs, state.profile.createdAt, nowTime]);

  const triggerTestReminder = useCallback(() => {
    const dict = getDict(state.settings.language);
    const todayKey = getTodayKey();
    const nowStr = getNowTimeStr();
    const sample = nextReminder;
    const targetHabit = sample?.habit ?? activeHabits[0];
    const slotLabel = sample?.time ?? nowStr;
    const userName = state.profile.name;

    const title = targetHabit
      ? dict.notifTestTitle(targetHabit.name, userName)
      : dict.notifTestEmptyTitle(userName);
    const detail = targetHabit
      ? targetHabit.type === 'counter'
        ? `${getLog(todayKey, targetHabit.id).value}/${targetHabit.target} ${targetHabit.unit}`
        : `${targetHabit.duration} ${dict.minUnit}`
      : '';
    const body = targetHabit
      ? dict.notifTestBody(slotLabel, detail, userName)
      : dict.notifTestEmptyBody(state.settings.reminderTime, userName);

    const notif = makeNotif('reminder', title, body);
    persist({
      ...state,
      notifications: [notif, ...state.notifications].slice(0, 30),
    });
    sendSystemNotification(title, body);
    triggerHaptic('heavy');
    showToast(dict.toastTestReminder(targetHabit?.name ?? '', userName));
  }, [
    state,
    nextReminder,
    activeHabits,
    getLog,
    persist,
    triggerHaptic,
    showToast,
  ]);

  // Live Foreground Reminder Scheduler + Missed Reminder Catch-up
  useEffect(() => {
    if (!hydrated || !state.profile.onboardingCompleted) return;
    if (!state.settings.notificationsEnabled) return;

    const checkDueReminders = () => {
      const cur = stateRef.current;
      if (!cur.settings.notificationsEnabled) return;
      const todayKey = getTodayKey();
      const nowStr = getNowTimeStr();
      const dict = getDict(cur.settings.language);
      const persistedFired = new Set(cur.firedReminderKeys?.[todayKey] ?? []);

      const scheduledToday = cur.habits.filter((h) =>
        isHabitActiveOnDate(h, todayKey, cur.profile.createdAt)
      );

      const dueNotifs: AppNotification[] = [];
      const newFiredSlotKeys: string[] = [];
      const missedItems: Array<{ name: string; slot: string }> = [];
      let dueToastMsg: string | null = null;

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
          if (slot > nowStr || completedSlots.has(slot)) return;
          const fireKey = `${todayKey}:${h.id}:${slot}`;
          const slotKey = `${h.id}:${slot}`;
          if (firedRemindersRef.current.has(fireKey) || persistedFired.has(slotKey)) return;
          firedRemindersRef.current.add(fireKey);
          newFiredSlotKeys.push(slotKey);

          const detail =
            h.type === 'counter'
              ? `${log.value}/${h.target} ${h.unit}`
              : `${h.duration} ${dict.minUnit}`;

          if (slot === nowStr) {
            const title = dict.notifDueTitle(h.name, cur.profile.name);
            const body = dict.notifDueBody(slot, detail, cur.profile.name);
            dueNotifs.push(makeNotif('reminder', title, body));
            sendSystemNotification(title, body);
            if (!dueToastMsg) {
              dueToastMsg = dict.toastDueReminder(h.name, slot, cur.profile.name);
            }
          } else {
            const title = dict.notifMissedTitle(h.name, cur.profile.name);
            const body = dict.notifMissedBody(slot, detail, cur.profile.name);
            dueNotifs.push(makeNotif('reminder', title, body));
            missedItems.push({ name: h.name, slot });
          }
        });
      });

      if (missedItems.length > 0 && !dueToastMsg) {
        const summary = dict.toastMissedReminders(
          missedItems.length,
          missedItems[0].name,
          missedItems[0].slot
        );
        sendSystemNotification('Kora', summary);
        dueToastMsg = summary;
      }

      if (dueNotifs.length > 0 || newFiredSlotKeys.length > 0) {
        const updated: AppState = {
          ...cur,
          notifications: [...dueNotifs, ...cur.notifications].slice(0, 30),
          firedReminderKeys: mergeFiredReminderKeys(
            cur.firedReminderKeys,
            todayKey,
            newFiredSlotKeys
          ),
        };
        persist(updated);
        if (dueNotifs.length > 0) {
          triggerHaptic('heavy');
          if (dueToastMsg) showToast(dueToastMsg);
        }
      }
    };

    checkDueReminders();
    const id = setInterval(checkDueReminders, 15000);
    return () => clearInterval(id);
  }, [
    hydrated,
    nowTime,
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

  const exportCalendarIcs = useCallback(() => {
    const dict = getDict(state.settings.language);
    const { ics, eventCount } = buildHabitsCalendarIcs(
      state.habits,
      state.settings.language
    );
    if (eventCount === 0) {
      showToast(dict.toastCalendarEmpty);
      return;
    }
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'kora-reminders.ics';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(dict.toastCalendarExported(eventCount));
    } else {
      Share.share({
        title: 'kora-reminders.ics',
        message: ics,
      }).catch(() => {});
    }
    triggerHaptic('light');
  }, [state.habits, state.settings.language, showToast, triggerHaptic]);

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
    const themeMode = state.settings.themeMode ?? 'system';
    const dark = state.settings.darkMode;
    const glass = state.settings.liquidGlass;
    const dict = getDict(lang);
    koraRepository.clear();
    const fresh = createInitialAppState();
    fresh.settings.language = lang;
    fresh.settings.themeMode = themeMode;
    fresh.settings.darkMode = dark;
    fresh.settings.liquidGlass = glass;
    persist(fresh);
    setSelectedDateKey(getTodayKey());
    triggerHaptic('light');
    showToast(dict.toastCleared);
  }, [
    state.settings.language,
    state.settings.themeMode,
    state.settings.darkMode,
    state.settings.liquidGlass,
    persist,
    showToast,
    triggerHaptic,
  ]);

  // Supabase Auth Session + Seamless Local-to-Cloud Merge
  const runCloudSyncForSession = useCallback(
    async (
      userId: string,
      email: string | undefined,
      fallbackName: string | undefined,
      fallbackAvatarUrl: string | undefined,
      showSuccessToast: boolean,
      mode: CloudSyncMode = 'auto'
    ) => {
      setIsSyncingCloud(true);
      try {
        const res = await syncLocalToCloud(
          userId,
          email,
          stateRef.current,
          fallbackName,
          fallbackAvatarUrl,
          mode
        );
        if (res.kind === 'needs_choice') {
          setCloudSyncChoice({
            userId,
            email,
            fallbackName,
            fallbackAvatarUrl,
            remoteDisplayName: res.remoteDisplayName,
            remoteHabitCount: res.remoteHabitCount,
            guestHabitCount: res.guestHabitCount,
          });
          setAccountPromptTrigger(null);
          return;
        }
        setCloudSyncChoice(null);
        if (res.error) {
          if (showSuccessToast) showToast(res.error);
          return;
        }
        persist(res.mergedState);
        setAccountPromptTrigger(null);
        if (showSuccessToast) {
          const dict = getDict(res.mergedState.settings.language);
          showToast(
            dict.toastCloudSynced(
              res.syncedHabitCount,
              res.mergedState.profile.name
            )
          );
        }
      } finally {
        setIsSyncingCloud(false);
      }
    },
    [persist, showToast]
  );

  const resolveCloudSyncChoice = useCallback(
    async (choice: 'cloud_only' | 'merge_guest') => {
      if (!cloudSyncChoice) return;
      const pending = cloudSyncChoice;
      await runCloudSyncForSession(
        pending.userId,
        pending.email,
        pending.fallbackName,
        pending.fallbackAvatarUrl,
        true,
        choice
      );
    },
    [cloudSyncChoice, runCloudSyncForSession]
  );

  useEffect(() => {
    if (!hydrated || !supabase) return;
    let active = true;

    const handleUser = (
      user: {
        id: string;
        email?: string;
        user_metadata?: {
          full_name?: string;
          name?: string;
          avatar_url?: string;
          picture?: string;
        };
      } | null,
      explicitSignIn: boolean
    ) => {
      if (!active) return;
      if (!user) {
        lastSyncedUserIdRef.current = null;
        setCloudUser(null);
        return;
      }
      const displayName =
        user.user_metadata?.full_name || user.user_metadata?.name;
      const avatarUrl =
        user.user_metadata?.avatar_url || user.user_metadata?.picture;
      setCloudUser({ id: user.id, email: user.email, displayName, avatarUrl });
      if (lastSyncedUserIdRef.current !== user.id) {
        lastSyncedUserIdRef.current = user.id;
        const wasGuestBefore = !stateRef.current.guestAccount?.isSignedIn;
        runCloudSyncForSession(
          user.id,
          user.email,
          displayName,
          avatarUrl,
          explicitSignIn || wasGuestBefore
        );
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      handleUser(data.session?.user ?? null, false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      handleUser(session?.user ?? null, event === 'SIGNED_IN');
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [hydrated, runCloudSyncForSession]);

  // Debounced sync of settings/profile while signed in (and not awaiting merge choice)
  useEffect(() => {
    if (!hydrated || !cloudUser?.id || cloudSyncChoice) return;
    const timer = setTimeout(() => {
      pushProfileSettingsToCloud(cloudUser.id, stateRef.current);
    }, 600);
    return () => clearTimeout(timer);
  }, [
    hydrated,
    cloudUser?.id,
    cloudSyncChoice,
    state.settings.themeMode,
    state.settings.liquidGlass,
    state.settings.hapticsEnabled,
    state.settings.reminderTime,
    state.settings.notificationsEnabled,
    state.settings.language,
  ]);

  // Web Push initial status & schedule sync
  useEffect(() => {
    if (!hydrated) return;
    getWebPushStatus().then(setWebPushStatus).catch(() => {});
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated || webPushStatus !== 'subscribed') return;
    const timer = setTimeout(() => {
      syncWebPushSchedule(stateRef.current);
    }, 700);
    return () => clearTimeout(timer);
  }, [
    hydrated,
    webPushStatus,
    state.habits,
    state.logs,
    state.settings.notificationsEnabled,
    state.settings.language,
    state.profile.name,
  ]);

  const syncNowWithCloud = useCallback(async () => {
    if (!cloudUser?.id) return;
    await runCloudSyncForSession(
      cloudUser.id,
      cloudUser.email,
      cloudUser.displayName,
      cloudUser.avatarUrl,
      true
    );
  }, [cloudUser, runCloudSyncForSession]);

  const signInGoogle = useCallback(async () => {
    return await signInWithGoogleOAuth();
  }, []);

  const signInGoogleToken = useCallback(
    async (token: string, nonce?: string) => {
      const res = await signInWithGoogleIdToken(token, nonce);
      if (res.error) return { error: res.error };
      return {};
    },
    []
  );

  const signInEmail = useCallback(
    async (email: string, password: string) => {
      const res = await signInWithEmailPassword(email, password);
      if (res.error) return { error: res.error };
      return {};
    },
    []
  );

  const signUpEmail = useCallback(
    async (email: string, password: string, displayName?: string) => {
      const resolvedName =
        displayName !== undefined ? displayName.trim() : stateRef.current.profile.name;
      if (resolvedName && resolvedName !== stateRef.current.profile.name) {
        persist({
          ...stateRef.current,
          profile: { ...stateRef.current.profile, name: resolvedName },
        });
      }
      const res = await signUpWithEmailPassword(email, password, resolvedName);
      if (res.error) return { error: res.error };
      return { needsConfirmation: res.needsConfirmation };
    },
    [persist]
  );

  const signOutAccount = useCallback(async () => {
    const currentSettings = stateRef.current.settings;
    const dict = getDict(currentSettings.language);
    await signOutSupabase();
    lastSyncedUserIdRef.current = null;
    setCloudUser(null);
    setCloudSyncChoice(null);
    // Constraint A: Signing out resets to a clean Guest state so Google profile/habits never leak back to Guest
    const cleanGuest = createInitialAppState();
    cleanGuest.settings = { ...currentSettings };
    cleanGuest.profile.onboardingCompleted = true;
    persist(cleanGuest);
    setSelectedDateKey(getTodayKey());
    triggerHaptic('light');
    showToast(dict.toastCloudSignedOut);
  }, [persist, showToast, triggerHaptic]);

  const enableBackgroundPush = useCallback(async () => {
    const dict = getDict(stateRef.current.settings.language);
    const res = await enableWebPushForBrowser(stateRef.current);
    setWebPushStatus(res.status);
    if (res.ok) {
      triggerHaptic('success');
      showToast(dict.toastWebPushOn(stateRef.current.profile.name));
    } else {
      showToast(
        res.status === 'denied'
          ? dict.toastWebPushDenied
          : res.error || dict.toastWebPushDenied
      );
    }
  }, [showToast, triggerHaptic]);

  const disableBackgroundPush = useCallback(async () => {
    const dict = getDict(stateRef.current.settings.language);
    await disableWebPushForBrowser();
    setWebPushStatus('ready');
    triggerHaptic('light');
    showToast(dict.toastWebPushOff);
  }, [showToast, triggerHaptic]);

  const testBackgroundPush = useCallback(async () => {
    const dict = getDict(stateRef.current.settings.language);
    const res = await sendBackgroundPushTest(stateRef.current);
    const status = await getWebPushStatus();
    setWebPushStatus(status);
    if (res.ok) {
      triggerHaptic('success');
      showToast(dict.toastWebPushSent);
    } else {
      showToast(res.error || dict.toastWebPushDenied);
    }
  }, [showToast, triggerHaptic]);

  const effectiveDarkMode = useMemo(() => {
    const mode = state.settings.themeMode ?? 'system';
    if (mode === 'dark') return true;
    if (mode === 'light') return false;
    return systemScheme === 'dark';
  }, [state.settings.themeMode, systemScheme]);

  const theme = useMemo(
    () => getThemePalette(effectiveDarkMode, state.settings.liquidGlass),
    [effectiveDarkMode, state.settings.liquidGlass]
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
      isGuestMode,
      guestHabitLimit,
      canCreateMoreHabits,
      accountPromptTrigger,
      requestAccountPrompt,
      dismissAccountPrompt,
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
      setThemeMode,
      toggleLiquidGlass,
      toggleNotifications,
      triggerTestReminder,
      toggleHaptics,
      setLanguage,
      setReminderTime,
      exportBackupJson,
      importBackupJson,
      exportCalendarIcs,
      clearAllData,
      isSyncingCloud,
      cloudSyncChoice,
      resolveCloudSyncChoice,
      webPushStatus,
      syncNowWithCloud,
      signInGoogle,
      signInGoogleToken,
      signInEmail,
      signUpEmail,
      signOutAccount,
      enableBackgroundPush,
      disableBackgroundPush,
      testBackgroundPush,
    }),
    [
      state,
      hydrated,
      theme,
      activeHabits,
      archivedHabits,
      unreadNotifications,
      nextReminder,
      isGuestMode,
      guestHabitLimit,
      canCreateMoreHabits,
      accountPromptTrigger,
      requestAccountPrompt,
      dismissAccountPrompt,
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
      setThemeMode,
      toggleLiquidGlass,
      toggleNotifications,
      triggerTestReminder,
      toggleHaptics,
      setLanguage,
      setReminderTime,
      exportBackupJson,
      importBackupJson,
      exportCalendarIcs,
      clearAllData,
      isSyncingCloud,
      cloudSyncChoice,
      resolveCloudSyncChoice,
      webPushStatus,
      syncNowWithCloud,
      signInGoogle,
      signInGoogleToken,
      signInEmail,
      signUpEmail,
      signOutAccount,
      enableBackgroundPush,
      disableBackgroundPush,
      testBackgroundPush,
    ]
  );

  return <KoraContext.Provider value={value}>{children}</KoraContext.Provider>;
};

export function useKora(): KoraContextValue {
  const ctx = useContext(KoraContext);
  if (!ctx) throw new Error('useKora must be used inside KoraProvider');
  return ctx;
}

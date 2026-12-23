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
  ACTIVE_HABIT_LIMIT,
  AppNotification,
  AppState,
  CelebrationEvent,
  ColorThemeId,
  CommunityBlueprint,
  DayStats,
  FocusGoal,
  GUEST_HABIT_LIMIT,
  Habit,
  HabitLog,
  HabitTemplate,
  Language,
  MicroPod,
  MicroPodDetail,
  MoodLevel,
  NotificationKind,
  NotificationSoundId,
  PodChallengeDays,
  PodCheerEmoji,
  PodDayStatus,
  StreakShieldState,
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
import { playKoraNotificationSound } from '../utils/sound';
import { buildHabitsCalendarIcs } from '../utils/calendarExport';
import { computeKoraMilestones } from '../utils/milestones';
import { supabase } from '../lib/supabase';
import {
  CloudSyncMode,
  createMicroPodOnCloud,
  deleteHabitFromCloud,
  deletePodOnCloud,
  fetchCommunityBlueprints,
  fetchPodsState,
  incrementBlueprintAdoption,
  joinMicroPodOnCloud,
  leaveMicroPodOnCloud,
  lookupPodForJoinOnCloud,
  postPodNoteOnCloud,
  pushHabitToCloud,
  pushLogToCloud,
  pushProfileSettingsToCloud,
  removeHabitBlueprintFromCloud,
  sendPodCheerOnCloud,
  signInWithEmailPassword,
  signInWithGoogleIdToken,
  signInWithGoogleOAuth,
  signOutSupabase,
  signUpWithEmailPassword,
  syncHabitBlueprintToCloud,
  syncLocalToCloud,
  syncPodMembersProgressOnCloud,
  togglePodNoteCheerOnCloud,
} from '../lib/cloudSync';
import {
  disableWebPushForBrowser,
  dispatchPodCheerWebPush,
  dispatchPodNoteWebPush,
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
  masteredHabits: Habit[];
  getAutonomyProgress: (habit: Habit) => {
    stage: 'building' | 'autonomy' | 'mastered';
    daysCompleted: number;
    targetDays: number;
    readyToGraduate: boolean;
  };
  startAutonomyChallenge: (habitId: string, targetDays?: number) => void;
  graduateHabit: (habitId: string) => void;
  reactivateMasteredHabit: (habitId: string) => void;
  unreadNotifications: number;
  nextReminder: UpcomingReminder | null;
  isGuestMode: boolean;
  guestHabitLimit: number;
  canCreateMoreHabits: boolean;
  accountPromptTrigger: AccountPromptTrigger | null;
  requestAccountPrompt: (trigger: AccountPromptTrigger, force?: boolean) => void;
  dismissAccountPrompt: (cooldownDays?: number) => void;
  selectedDateKey: string;
  setSelectedDateKey: (dateKey: string) => void;
  undoQuickCompletion: () => void;
  showToast: (msg: string) => void;
  celebration: CelebrationEvent | null;
  dismissCelebration: () => void;
  getScheduledHabitsForDate: (dateKey: string) => Habit[];
  getLog: (dateKey: string, habitId: string) => HabitLog;
  isHabitCompleted: (habit: Habit, log: HabitLog) => boolean;
  getDayStats: (dateKey: string) => DayStats;
  getOverallStreak: () => number;
  getBestOverallStreak: () => number;
  getHabitStreak: (habit: Habit) => number;
  getHabitBestStreak: (habit: Habit) => number;
  getHabit30DayRate: (habit: Habit) => number;
  streakShields: StreakShieldState;
  isYesterdayAtRisk: boolean;
  protectYesterdayWithShield: () => void;
  toggleCheckin: (habitId: string, source?: 'timeline') => void;
  incrementHabit: (habitId: string, delta?: number) => void;
  changeHabitSlot: (habitId: string, time: string, action: 'toggle' | 1 | -1) => void;
  toggleSkipHabit: (habitId: string) => void;
  completeHabitLite: (habitId: string) => void;
  logHabitMoodNote: (dateKey: string, mood: MoodLevel, note?: string, habitId?: string) => void;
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
  setColorTheme: (colorTheme: ColorThemeId) => void;
  toggleLiquidGlass: () => void;
  toggleNotifications: () => void;
  toggleNotificationSound: () => void;
  setNotificationSoundId: (soundId: NotificationSoundId) => void;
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
  communityBlueprints: CommunityBlueprint[];
  isLoadingBlueprints: boolean;
  refreshCommunityBlueprints: () => Promise<void>;
  currentUserId?: string;
  myPods: MicroPodDetail[];
  openPods: MicroPod[];
  isLoadingPods: boolean;
  refreshPods: () => Promise<void>;
  createPodForHabit: (params: {
    habit: Habit;
    title: string;
    description: string;
    challengeDays: PodChallengeDays;
    isOpen: boolean;
  }) => Promise<{ podId?: string; inviteCode?: string; error?: string; requiresAuth?: boolean }>;
  previewPodForJoin: (podIdOrCode: string) => Promise<{
    pod?: MicroPod;
    willAutoAddHabit: boolean;
    alreadyMember: boolean;
  }>;
  joinPod: (podIdOrCode: string) => Promise<{ ok: boolean; podId?: string }>;
  leavePod: (podId: string) => Promise<void>;
  deletePod: (podId: string) => Promise<boolean>;
  cheerPodMember: (
    podId: string,
    targetUserId: string,
    targetName: string,
    emoji: PodCheerEmoji
  ) => Promise<void>;
  postPodNote: (podId: string, content: string) => Promise<boolean>;
  togglePodNoteCheer: (podId: string, noteId: string) => Promise<void>;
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

interface KoraToastContextValue {
  toastMessage: string | null;
  quickCompletionName: string | null;
  undoQuickCompletion: () => void;
  showToast: (msg: string) => void;
  dismissToast: () => void;
}

const KoraContext = createContext<KoraContextValue | null>(null);
const KoraThemeContext = createContext<ThemePalette | null>(null);
const KoraClockContext = createContext<string>('00:00');
const KoraToastContext = createContext<KoraToastContextValue | null>(null);

function getHabitCreatedKey(habit: Habit, fallback?: string): string {
  return habit.createdAt || fallback || getTodayKey();
}

function isHabitActiveOnDate(
  habit: Habit,
  dateKey: string,
  fallbackCreatedAt?: string
): boolean {
  if (habit.archived) return false;
  if (habit.autonomyStage === 'mastered') {
    const mDate = habit.masteredAt || getTodayKey();
    if (dateKey >= mDate) return false;
  }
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

function normalizeStreakShields(shields?: StreakShieldState): StreakShieldState {
  return {
    count: shields?.count ?? 1,
    maxCount: shields?.maxCount ?? 2,
    protectedDates: shields?.protectedDates ?? [],
    awardedMilestones: shields?.awardedMilestones ?? [],
  };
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

  const shielded = new Set(state.streakShields?.protectedDates ?? []);
  const todayStats = computeDayStats(state, todayKey);
  const todayOk =
    (todayStats.pct >= 80 && todayStats.total > 0) || shielded.has(todayKey);
  const startOffset = todayOk ? 0 : 1;
  let streak = 0;
  for (let i = startOffset; i < 60; i++) {
    const key = toDateKey(addDays(today, -i));
    if (key < earliestCreated) break;
    if (shielded.has(key)) {
      streak++;
      continue;
    }
    const stats = computeDayStats(state, key);
    if (stats.total === 0) continue;
    if (stats.pct >= 60 && stats.completed > 0) streak++;
    else break;
  }
  return streak;
}

function computeBestOverallStreak(state: AppState): number {
  const today = getToday();
  const earliestCreated = state.habits
    .filter((h) => !h.archived)
    .reduce((min, h) => {
      const k = getHabitCreatedKey(h, state.profile.createdAt);
      return k < min ? k : min;
    }, state.profile.createdAt || getTodayKey());
  const shielded = new Set(state.streakShields?.protectedDates ?? []);
  let best = 0;
  let cur = 0;
  for (let i = 59; i >= 0; i--) {
    const key = toDateKey(addDays(today, -i));
    if (key < earliestCreated) continue;
    if (shielded.has(key)) {
      cur++;
      if (cur > best) best = cur;
      continue;
    }
    const stats = computeDayStats(state, key);
    if (stats.total === 0) continue;
    if (stats.pct >= 60 && stats.completed > 0) {
      cur++;
      if (cur > best) best = cur;
    } else {
      cur = 0;
    }
  }
  return Math.max(best, computeOverallStreak(state));
}

function computeHabitBestStreakForState(state: AppState, habit: Habit): number {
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
}

function applyMilestoneUnlocks(
  targetState: AppState,
  podCount: number,
  silent: boolean
): { state: AppState; unlockedIds: string[] } {
  const dict = getDict(targetState.settings.language);
  const overallStreak = computeOverallStreak(targetState);
  const list = computeKoraMilestones({
    habits: targetState.habits,
    logs: targetState.logs,
    overallStreak,
    podCount,
    getDayStats: (key) => computeDayStats(targetState, key),
    getHabitBestStreak: (habit) => computeHabitBestStreakForState(targetState, habit),
    dict,
    unlockedMilestones: targetState.unlockedMilestones,
    shieldUsedCount: targetState.streakShields?.protectedDates.length ?? 0,
    reflectionCount: Object.keys(targetState.dailyReflections ?? {}).length,
  });

  const existing = targetState.unlockedMilestones ?? {};
  const newlyUnlocked = list.filter((m) => m.unlocked && !existing[m.id]);
  if (newlyUnlocked.length === 0) {
    if (targetState.unlockedMilestones === undefined && silent) {
      return {
        state: { ...targetState, unlockedMilestones: {} },
        unlockedIds: [],
      };
    }
    return { state: targetState, unlockedIds: [] };
  }

  const stamp = silent
    ? targetState.profile.createdAt || getTodayKey()
    : new Date().toISOString();
  const nextMap = { ...existing };
  newlyUnlocked.forEach((m) => {
    nextMap[m.id] = stamp;
  });

  return {
    state: { ...targetState, unlockedMilestones: nextMap },
    unlockedIds: silent ? [] : newlyUnlocked.map((m) => m.id),
  };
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
  body: string,
  habitMeta?: Pick<Habit, 'id' | 'icon' | 'color'>
): AppNotification {
  return {
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    title,
    body,
    createdAt: new Date().toISOString(),
    read: false,
    ...(habitMeta
      ? {
          habitId: habitMeta.id,
          habitIcon: habitMeta.icon,
          habitColor: habitMeta.color,
        }
      : {}),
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

function buildHabitPodTelemetry(
  state: AppState,
  habit: Habit | undefined,
  todayKey: string
): {
  currentStreak: number;
  todayStatus: PodDayStatus;
  completedAt?: string;
  recentDays: Record<string, PodDayStatus>;
} {
  const today = getToday();
  const recentDays: Record<string, PodDayStatus> = {};
  if (!habit) {
    return {
      currentStreak: computeOverallStreak(state),
      todayStatus: 'pending',
      recentDays: { [todayKey]: 'pending' },
    };
  }
  for (let i = 6; i >= 0; i--) {
    const key = toDateKey(addDays(today, -i));
    const log = state.logs[key]?.[habit.id];
    if (log?.skipped) recentDays[key] = 'rest';
    else if (log && isHabitLogComplete(habit, log)) recentDays[key] = 'done';
    else recentDays[key] = 'pending';
  }
  const todayLog = state.logs[todayKey]?.[habit.id];
  const todayStatus = recentDays[todayKey] ?? 'pending';
  let completedAt: string | undefined;
  if (todayStatus === 'done' && todayLog?.updatedAt) {
    const d = new Date(todayLog.updatedAt);
    if (!Number.isNaN(d.getTime())) {
      completedAt = `${String(d.getHours()).padStart(2, '0')}:${String(
        d.getMinutes()
      ).padStart(2, '0')}`;
    }
  }
  return {
    currentStreak: computeHabitStreak(state, habit),
    todayStatus,
    completedAt,
    recentDays,
  };
}

export const KoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => createInitialAppState());
  const systemScheme = useColorScheme();
  const [hydrated, setHydrated] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getTodayKey());
  const [nowTime, setNowTime] = useState(getNowTimeStr);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [celebrationQueue, setCelebrationQueue] = useState<CelebrationEvent[]>([]);
  const celebration = celebrationQueue[0] ?? null;
  const milestoneSeededRef = useRef(false);
  const celebratedBadgeIdsRef = useRef<Set<string>>(new Set());
  const myPodsCountRef = useRef(0);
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
  const [communityBlueprints, setCommunityBlueprints] = useState<CommunityBlueprint[]>([]);
  const [isLoadingBlueprints, setIsLoadingBlueprints] = useState(false);
  const [myPods, setMyPods] = useState<MicroPodDetail[]>([]);
  myPodsCountRef.current = myPods.length;
  const [openPods, setOpenPods] = useState<MicroPod[]>([]);
  const [isLoadingPods, setIsLoadingPods] = useState(false);
  const seenPodCheerIdsRef = useRef<Set<string>>(new Set());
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
          if (loaded.unlockedMilestones) {
            Object.keys(loaded.unlockedMilestones).forEach((id) =>
              celebratedBadgeIdsRef.current.add(id)
            );
          }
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
      const next = getNowTimeStr();
      setNowTime((prev) => (prev === next ? prev : next));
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

  const dismissToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const enqueueCelebration = useCallback((...events: CelebrationEvent[]) => {
    if (events.length === 0) return;
    setCelebrationQueue((prev) => [...prev, ...events]);
  }, []);

  const dismissCelebration = useCallback(() => {
    setCelebrationQueue((prev) => prev.slice(1));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!milestoneSeededRef.current) {
      milestoneSeededRef.current = true;
      const seeded = applyMilestoneUnlocks(state, myPods.length, true);
      Object.keys(seeded.state.unlockedMilestones ?? {}).forEach((id) =>
        celebratedBadgeIdsRef.current.add(id)
      );
      if (seeded.state !== state) {
        persist(seeded.state);
      }
      return;
    }
    const { state: nextState, unlockedIds } = applyMilestoneUnlocks(
      state,
      myPods.length,
      false
    );
    if (unlockedIds.length > 0) {
      const freshUncelebrated = unlockedIds.filter(
        (id) => !celebratedBadgeIdsRef.current.has(id)
      );
      unlockedIds.forEach((id) => celebratedBadgeIdsRef.current.add(id));
      persist(nextState);
      if (freshUncelebrated.length > 0) {
        enqueueCelebration(
          ...freshUncelebrated.map((badgeId) => ({
            kind: 'badge' as const,
            badgeId,
          }))
        );
      }
    }
  }, [hydrated, state, myPods.length, persist, enqueueCelebration]);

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
      if (cur.guestAccount?.isSignedIn && !(force && !cloudUser?.id)) return;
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
    [cloudUser?.id, isPromptInCooldown, persist]
  );

  const ensureActiveCloudUserId = useCallback(async (): Promise<string | null> => {
    if (cloudUser?.id) return cloudUser.id;
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      const sessionUser = data.session?.user;
      if (sessionUser?.id) {
        const displayName =
          sessionUser.user_metadata?.full_name || sessionUser.user_metadata?.name;
        const avatarUrl =
          sessionUser.user_metadata?.avatar_url || sessionUser.user_metadata?.picture;
        setCloudUser({
          id: sessionUser.id,
          email: sessionUser.email,
          displayName,
          avatarUrl,
        });
        return sessionUser.id;
      }
    }
    const cur = stateRef.current;
    const dict = getDict(cur.settings.language);
    if (cur.guestAccount?.isSignedIn) {
      persist({
        ...cur,
        guestAccount: {
          ...cur.guestAccount,
          isSignedIn: false,
        },
      });
      showToast(dict.toastSessionExpired);
    }
    setAccountPromptTrigger('community');
    return null;
  }, [cloudUser?.id, persist, showToast]);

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
    () =>
      state.habits.filter(
        (h) => !h.archived && h.autonomyStage !== 'mastered'
      ),
    [state.habits]
  );
  const canCreateMoreHabits = activeHabits.length < ACTIVE_HABIT_LIMIT;

  useEffect(() => {
    if (!hydrated || !state.profile.onboardingCompleted || !isGuestMode) return;
    if (celebration) return;
    if (computeOverallStreak(state) >= 3) {
      requestAccountPrompt('milestone_3_days');
    }
  }, [hydrated, state, isGuestMode, celebration, requestAccountPrompt]);

  const archivedHabits = useMemo(
    () =>
      state.habits.filter(
        (h) => Boolean(h.archived) && h.autonomyStage !== 'mastered'
      ),
    [state.habits]
  );
  const masteredHabits = useMemo(
    () => state.habits.filter((h) => h.autonomyStage === 'mastered'),
    [state.habits]
  );

  const getAutonomyProgress = useCallback(
    (habit: Habit) => {
      const stage = habit.autonomyStage ?? 'building';
      const targetDays = habit.autonomyTargetDays ?? 7;
      if (stage === 'mastered') {
        return {
          stage: 'mastered' as const,
          daysCompleted: targetDays,
          targetDays,
          readyToGraduate: true,
        };
      }
      if (stage !== 'autonomy' || !habit.autonomyStartDate) {
        return {
          stage: 'building' as const,
          daysCompleted: 0,
          targetDays,
          readyToGraduate: false,
        };
      }
      const startKey = habit.autonomyStartDate;
      const todayKey = getTodayKey();
      const today = getToday();
      let daysCompleted = 0;
      for (let i = 0; i < 45; i++) {
        const key = toDateKey(addDays(today, -i));
        if (key < startKey) break;
        if (key > todayKey) continue;
        const log = state.logs[key]?.[habit.id];
        if (log && (isHabitLogComplete(habit, log) || log.skipped)) {
          daysCompleted++;
        }
      }
      return {
        stage: 'autonomy' as const,
        daysCompleted,
        targetDays,
        readyToGraduate: daysCompleted >= targetDays,
      };
    },
    [state.logs]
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

  // Per-data-mutation O(1) caches so CalendarHeader, Today, Insights, Account & Milestones
  // share computed day stats, streaks, and 30-day rates instead of recomputing from scratch.
  const statsCache = useMemo(
    () => ({
      dayStats: new Map<string, DayStats>(),
      habitStreak: new Map<string, number>(),
      habitBestStreak: new Map<string, number>(),
      habit30DayRate: new Map<string, number>(),
      overallStreak: null as number | null,
      bestOverallStreak: null as number | null,
    }),
    [state.habits, state.logs, state.profile.createdAt, state.streakShields]
  );

  const getDayStats = useCallback(
    (dateKey: string) => {
      const cached = statsCache.dayStats.get(dateKey);
      if (cached) return cached;
      const computed = computeDayStats(state, dateKey);
      statsCache.dayStats.set(dateKey, computed);
      return computed;
    },
    [state, statsCache]
  );

  const getOverallStreak = useCallback(() => {
    if (statsCache.overallStreak !== null) return statsCache.overallStreak;
    const computed = computeOverallStreak(state);
    statsCache.overallStreak = computed;
    return computed;
  }, [state, statsCache]);

  const getBestOverallStreak = useCallback(() => {
    if (statsCache.bestOverallStreak !== null) return statsCache.bestOverallStreak;
    const computed = computeBestOverallStreak(state);
    statsCache.bestOverallStreak = computed;
    return computed;
  }, [state, statsCache]);

  const getHabitStreak = useCallback(
    (habit: Habit) => {
      const cached = statsCache.habitStreak.get(habit.id);
      if (cached !== undefined) return cached;
      const computed = computeHabitStreak(state, habit);
      statsCache.habitStreak.set(habit.id, computed);
      return computed;
    },
    [state, statsCache]
  );

  const getHabitBestStreak = useCallback(
    (habit: Habit) => {
      const cached = statsCache.habitBestStreak.get(habit.id);
      if (cached !== undefined) return cached;
      const computed = computeHabitBestStreakForState(state, habit);
      statsCache.habitBestStreak.set(habit.id, computed);
      return computed;
    },
    [state, statsCache]
  );

  // Real-data accurate consistency rate: respects habit.createdAt within last 30 days
  const getHabit30DayRate = useCallback(
    (habit: Habit) => {
      const cached = statsCache.habit30DayRate.get(habit.id);
      if (cached !== undefined) return cached;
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
      const rate = scheduled === 0 ? 0 : Math.round((completed / scheduled) * 100);
      statsCache.habit30DayRate.set(habit.id, rate);
      return rate;
    },
    [state.logs, state.profile.createdAt, statsCache]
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
        enqueueCelebration({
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
              dict.notifStreakBody(habit.name, userName),
              habit
            );
        const extraNotifs: AppNotification[] = [];
        let nextShields = updatedState.streakShields;
        if (streakVal >= 7 && streakVal % 7 === 0) {
          const curShields = normalizeStreakShields(updatedState.streakShields);
          if (!curShields.awardedMilestones.includes(streakVal)) {
            const nextCount = Math.min(curShields.maxCount, curShields.count + 1);
            nextShields = {
              ...curShields,
              count: nextCount,
              awardedMilestones: [...curShields.awardedMilestones, streakVal],
            };
            if (nextCount > curShields.count) {
              extraNotifs.push(
                makeNotif(
                  'milestone',
                  dict.shieldEarnedNotifTitle,
                  dict.shieldEarnedNotifBody(streakVal)
                )
              );
            }
          }
        }
        updatedState = {
          ...nextState,
          streakShields: nextShields ?? nextState.streakShields,
          notifications: [...extraNotifs, notif, ...nextState.notifications].slice(0, 30),
        };
      } else {
        triggerHaptic('heavy');
        enqueueCelebration({
          kind: 'habit',
          habit,
          habitStreak: computeHabitStreak(nextState, habit),
        });
      }

      return updatedState;
    },
    [selectedDateKey, triggerHaptic, enqueueCelebration]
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
    setCelebrationQueue((prev) =>
      prev.filter((event) => !(event.kind === 'habit' && event.habit?.id === habitId))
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
      const activeSlot = slots.find((slot) => slot.time === time);
      const prevSlotVal = activeSlot ? getSlotValue(current, activeSlot) : 0;
      const nextSlotVal = activeSlot ? getSlotValue(updated, activeSlot) : 0;
      const slotCompletedNow = Boolean(
        activeSlot && prevSlotVal < activeSlot.target && nextSlotVal >= activeSlot.target
      );
      const goal = updated.slotGoal ?? habit.target;
      if (current.value < goal && isHabitLogComplete(habit, updated)) {
        nextState = maybeCelebrateAndNotify(
          habit,
          nextState,
          computeOverallStreak(state),
          computeDayStats(state, selectedDateKey).pct
        );
      } else if (slotCompletedNow) {
        triggerHaptic('heavy');
        enqueueCelebration({
          kind: 'habit',
          habit,
          slotTime: time,
          habitStreak: computeHabitStreak(nextState, habit),
        });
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
    [selectedDateKey, state, cloudUser?.id, persist, maybeCelebrateAndNotify, enqueueCelebration, triggerHaptic, showToast]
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

  const streakShields = useMemo(
    () => normalizeStreakShields(state.streakShields),
    [state.streakShields]
  );

  const isYesterdayAtRisk = useMemo(() => {
    if (streakShields.count <= 0 || activeHabits.length === 0) return false;
    const today = getToday();
    const yesterdayKey = toDateKey(addDays(today, -1));
    if (streakShields.protectedDates.includes(yesterdayKey)) return false;

    const earliestCreated = activeHabits.reduce((min, h) => {
      const k = getHabitCreatedKey(h, state.profile.createdAt);
      return k < min ? k : min;
    }, toDateKey(today));
    if (yesterdayKey < earliestCreated) return false;

    const yStats = computeDayStats(state, yesterdayKey);
    if (yStats.total === 0 || (yStats.pct >= 60 && yStats.completed > 0)) {
      return false;
    }

    // Check if user had at least 1 active completed day before yesterday (so there is a streak to rescue)
    for (let i = 2; i < 15; i++) {
      const key = toDateKey(addDays(today, -i));
      if (key < earliestCreated) break;
      if (streakShields.protectedDates.includes(key)) return true;
      const st = computeDayStats(state, key);
      if (st.total === 0) continue;
      return st.pct >= 60 && st.completed > 0;
    }
    return false;
  }, [activeHabits, state, streakShields]);

  const protectYesterdayWithShield = useCallback(() => {
    const dict = getDict(state.settings.language);
    const curShields = normalizeStreakShields(state.streakShields);
    const yesterdayKey = toDateKey(addDays(getToday(), -1));
    if (curShields.count <= 0 || curShields.protectedDates.includes(yesterdayKey)) {
      return;
    }
    const nextShields: StreakShieldState = {
      ...curShields,
      count: curShields.count - 1,
      protectedDates: [...curShields.protectedDates, yesterdayKey],
    };
    persist({
      ...state,
      streakShields: nextShields,
    });
    triggerHaptic('success');
    showToast(dict.shieldActivatedToast(state.profile.name));
  }, [state, persist, triggerHaptic, showToast]);

  const completeHabitLite = useCallback(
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
      const habit = state.habits.find((h) => h.id === habitId);
      if (!habit) return;

      const slots = getHabitSlots(habit);
      const slotValues =
        slots.length > 0
          ? Object.fromEntries(slots.map((s) => [s.time, s.target]))
          : undefined;
      const goal = slots.length > 0
        ? slots.reduce((sum, s) => sum + s.target, 0)
        : habit.target;

      const prevStreak = computeOverallStreak(state);
      const prevDayPct = computeDayStats(state, selectedDateKey).pct;
      const existing = state.logs[selectedDateKey]?.[habitId];
      const updatedLog: HabitLog = {
        value: goal,
        skipped: false,
        liteCompleted: true,
        mood: existing?.mood ?? 'tired',
        reflectionNote: existing?.reflectionNote,
        slotValues,
        slotGoal: slots.length > 0 ? goal : undefined,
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
      nextState = maybeCelebrateAndNotify(habit, nextState, prevStreak, prevDayPct);
      persist(nextState);
      showToast(dict.liteCompletedToast(habit.name, state.profile.name));
      if (cloudUser?.id) {
        pushLogToCloud(cloudUser.id, selectedDateKey, habitId, updatedLog);
      }
    },
    [state, selectedDateKey, cloudUser?.id, persist, maybeCelebrateAndNotify, showToast]
  );

  const logHabitMoodNote = useCallback(
    (dateKey: string, mood: MoodLevel, note?: string, habitId?: string) => {
      const dict = getDict(state.settings.language);
      const cleanNote = note?.trim() || undefined;
      let nextLogs = state.logs;
      if (habitId) {
        const current = state.logs[dateKey]?.[habitId] ?? {
          value: 0,
          skipped: false,
        };
        const updatedLog: HabitLog = {
          ...current,
          mood,
          reflectionNote: cleanNote ?? current.reflectionNote,
          updatedAt: new Date().toISOString(),
        };
        nextLogs = {
          ...state.logs,
          [dateKey]: {
            ...(state.logs[dateKey] ?? {}),
            [habitId]: updatedLog,
          },
        };
        if (cloudUser?.id) {
          pushLogToCloud(cloudUser.id, dateKey, habitId, updatedLog);
        }
      }
      const nextReflections = {
        ...(state.dailyReflections ?? {}),
        [dateKey]: {
          mood,
          note: cleanNote ?? state.dailyReflections?.[dateKey]?.note ?? '',
          updatedAt: new Date().toISOString(),
        },
      };
      persist({
        ...state,
        logs: nextLogs,
        dailyReflections: nextReflections,
      });
      triggerHaptic('light');
      showToast(dict.moodSavedToast);
    },
    [state, cloudUser?.id, persist, triggerHaptic, showToast]
  );

  const upsertHabit = useCallback(
    (input: Omit<Habit, 'id'> & { id?: string }) => {
      const dict = getDict(state.settings.language);
      const todayKey = getTodayKey();
      const nowStr = getNowTimeStr();
      const currentActiveCount = state.habits.filter(
        (h) => !h.archived && h.autonomyStage !== 'mastered'
      ).length;
      if (!input.id && currentActiveCount >= ACTIVE_HABIT_LIMIT) {
        showToast(dict.activeLimitBody);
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
        const syncedTarget: Habit = { ...targetHabit, syncStatus: 'synced' };
        pushHabitToCloud(cloudUser.id, syncedTarget);
        syncHabitBlueprintToCloud(
          cloudUser.id,
          syncedTarget,
          state.profile.name,
          state.profile.avatarUrl
        );
        if (!input.id && targetHabit.sourceBlueprintId) {
          incrementBlueprintAdoption(targetHabit.sourceBlueprintId);
          setCommunityBlueprints((prev) =>
            prev.map((bp) =>
              bp.id === targetHabit.sourceBlueprintId
                ? { ...bp, adoptionsCount: bp.adoptionsCount + 1 }
                : bp
            )
          );
        }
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
    [state, isGuestMode, cloudUser?.id, persist, showToast, triggerHaptic, requestAccountPrompt]
  );

  const addHabitFromTemplate = useCallback(
    (tpl: HabitTemplate) => {
      const dict = getDict(state.settings.language);
      const currentActiveCount = state.habits.filter(
        (h) => !h.archived && h.autonomyStage !== 'mastered'
      ).length;
      if (currentActiveCount >= ACTIVE_HABIT_LIMIT) {
        showToast(dict.activeLimitBody);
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
        const archivedHabit: Habit = { ...targetHabit, archived: true, syncStatus: 'synced' };
        pushHabitToCloud(cloudUser.id, archivedHabit);
        syncHabitBlueprintToCloud(
          cloudUser.id,
          archivedHabit,
          state.profile.name,
          state.profile.avatarUrl
        );
      }
    },
    [state, cloudUser?.id, persist, showToast, triggerHaptic]
  );

  const restoreHabit = useCallback(
    (habitId: string) => {
      const dict = getDict(state.settings.language);
      const currentActiveCount = state.habits.filter(
        (h) => !h.archived && h.autonomyStage !== 'mastered'
      ).length;
      if (currentActiveCount >= ACTIVE_HABIT_LIMIT) {
        showToast(dict.activeLimitBody);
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
        const restoredHabit: Habit = { ...targetHabit, archived: false, syncStatus: 'synced' };
        pushHabitToCloud(cloudUser.id, restoredHabit);
        syncHabitBlueprintToCloud(
          cloudUser.id,
          restoredHabit,
          state.profile.name,
          state.profile.avatarUrl
        );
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
        removeHabitBlueprintFromCloud(cloudUser.id, habitId);
      }
    },
    [state, cloudUser?.id, persist, showToast, triggerHaptic]
  );

  const startAutonomyChallenge = useCallback(
    (habitId: string, targetDays = 7) => {
      const dict = getDict(state.settings.language);
      const target = state.habits.find((h) => h.id === habitId);
      if (!target) return;
      const todayKey = getTodayKey();
      const updatedHabit: Habit = {
        ...target,
        autonomyStage: 'autonomy',
        autonomyStartDate: todayKey,
        autonomyTargetDays: targetDays,
        reminderEnabled: false,
        syncStatus:
          target.syncStatus === 'synced' ? 'pending' : target.syncStatus ?? 'local',
      };
      persist({
        ...state,
        habits: state.habits.map((h) => (h.id === habitId ? updatedHabit : h)),
      });
      triggerHaptic('success');
      showToast(dict.toastAutonomyStarted(target.name));
      if (cloudUser?.id) {
        pushHabitToCloud(cloudUser.id, { ...updatedHabit, syncStatus: 'synced' });
      }
    },
    [state, cloudUser?.id, persist, triggerHaptic, showToast]
  );

  const graduateHabit = useCallback(
    (habitId: string) => {
      const dict = getDict(state.settings.language);
      const target = state.habits.find((h) => h.id === habitId);
      if (!target) return;
      const todayKey = getTodayKey();
      const updatedHabit: Habit = {
        ...target,
        autonomyStage: 'mastered',
        masteredAt: todayKey,
        archived: false,
        reminderEnabled: false,
        syncStatus:
          target.syncStatus === 'synced' ? 'pending' : target.syncStatus ?? 'local',
      };
      persist({
        ...state,
        habits: state.habits.map((h) => (h.id === habitId ? updatedHabit : h)),
      });
      triggerHaptic('success');
      enqueueCelebration({
        kind: 'habit',
        habit: updatedHabit,
        habitStreak: computeHabitStreak(state, target),
      });
      showToast(dict.toastGraduated(target.name, state.profile.name));
      if (cloudUser?.id) {
        pushHabitToCloud(cloudUser.id, { ...updatedHabit, syncStatus: 'synced' });
      }
    },
    [state, cloudUser?.id, persist, triggerHaptic, enqueueCelebration, showToast]
  );

  const reactivateMasteredHabit = useCallback(
    (habitId: string) => {
      const dict = getDict(state.settings.language);
      const currentActiveCount = state.habits.filter(
        (h) => !h.archived && h.autonomyStage !== 'mastered'
      ).length;
      if (currentActiveCount >= ACTIVE_HABIT_LIMIT) {
        showToast(dict.activeLimitBody);
        return;
      }
      const target = state.habits.find((h) => h.id === habitId);
      if (!target) return;
      const updatedHabit: Habit = {
        ...target,
        autonomyStage: 'building',
        autonomyStartDate: undefined,
        masteredAt: undefined,
        archived: false,
        syncStatus:
          target.syncStatus === 'synced' ? 'pending' : target.syncStatus ?? 'local',
      };
      persist({
        ...state,
        habits: state.habits.map((h) => (h.id === habitId ? updatedHabit : h)),
      });
      triggerHaptic('light');
      showToast(dict.toastReactivated(target.name));
      if (cloudUser?.id) {
        pushHabitToCloud(cloudUser.id, { ...updatedHabit, syncStatus: 'synced' });
      }
    },
    [state, cloudUser?.id, persist, triggerHaptic, showToast]
  );

  const completeOnboarding = useCallback(
    (payload: OnboardingPayload) => {
      const dict = getDict(payload.language);
      const trimmedName = payload.name.trim();
      const existingTemplateIds = new Set(
        state.habits.map((h) => h.templateId).filter(Boolean)
      );
      const existingActiveCount = state.habits.filter(
        (h) => !h.archived && h.autonomyStage !== 'mastered'
      ).length;
      const slotsLeft = Math.max(0, ACTIVE_HABIT_LIMIT - existingActiveCount);
      const newHabits = payload.selectedTemplates
        .filter((tpl) => !existingTemplateIds.has(tpl.templateId))
        .slice(0, slotsLeft)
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

  const setColorTheme = useCallback(
    (colorTheme: ColorThemeId) => {
      persist({
        ...state,
        settings: { ...state.settings, colorTheme },
      });
      triggerHaptic('light');
    },
    [state, persist, triggerHaptic]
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
    const nextState: AppState = {
      ...state,
      settings: { ...state.settings, notificationsEnabled: next },
    };
    persist(nextState);
    if (next) {
      requestSystemNotificationPermission()
        .then((perm) => {
          if (perm === 'granted') {
            enableWebPushForBrowser(nextState)
              .then((res) => setWebPushStatus(res.status))
              .catch(() => {});
          }
        })
        .catch(() => {});
      showToast(dict.toastNotifOn);
    } else {
      disableWebPushForBrowser()
        .then(() => setWebPushStatus('ready'))
        .catch(() => {});
      showToast(dict.toastNotifOff);
    }
    triggerHaptic('light');
  }, [state, persist, showToast, triggerHaptic]);

  const toggleNotificationSound = useCallback(() => {
    const dict = getDict(state.settings.language);
    const currentEnabled = state.settings.notificationSoundEnabled !== false;
    const next = !currentEnabled;
    persist({
      ...state,
      settings: { ...state.settings, notificationSoundEnabled: next },
    });
    if (next) {
      playKoraNotificationSound(state.settings.notificationSoundId ?? 'windchime');
      showToast(dict.toastNotifSoundOn);
    } else {
      showToast(dict.toastNotifSoundOff);
    }
    triggerHaptic('light');
  }, [state, persist, showToast, triggerHaptic]);

  const setNotificationSoundId = useCallback(
    (notificationSoundId: NotificationSoundId) => {
      persist({
        ...state,
        settings: {
          ...state.settings,
          notificationSoundEnabled: true,
          notificationSoundId,
        },
      });
      playKoraNotificationSound(notificationSoundId);
      triggerHaptic('light');
    },
    [state, persist, triggerHaptic]
  );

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

    const notif = makeNotif('reminder', title, body, targetHabit);
    persist({
      ...state,
      notifications: [notif, ...state.notifications].slice(0, 30),
    });
    sendSystemNotification(title, body);
    playKoraNotificationSound('windchime');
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
            dueNotifs.push(makeNotif('reminder', title, body, h));
            sendSystemNotification(title, body);
            if (!dueToastMsg) {
              dueToastMsg = dict.toastDueReminder(h.name, slot, cur.profile.name);
            }
          } else {
            const title = dict.notifMissedTitle(h.name, cur.profile.name);
            const body = dict.notifMissedBody(slot, detail, cur.profile.name);
            dueNotifs.push(makeNotif('reminder', title, body, h));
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
          playKoraNotificationSound('windchime');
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

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = state.settings.language;
    }
  }, [state.settings.language]);

  const setLanguage = useCallback(
    (language: Language) => {
      if (language === state.settings.language) return;
      const nextState: AppState = {
        ...state,
        settings: { ...state.settings, language },
      };
      persist(nextState);
      triggerHaptic('light');
      showToast(getDict(language).toastLanguageChanged);
      if (cloudUser?.id) {
        pushProfileSettingsToCloud(cloudUser.id, nextState);
      }
    },
    [state, cloudUser?.id, persist, triggerHaptic, showToast]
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
        const seededMerged = applyMilestoneUnlocks(
          res.mergedState,
          myPodsCountRef.current,
          true
        ).state;
        Object.keys(seededMerged.unlockedMilestones ?? {}).forEach((id) =>
          celebratedBadgeIdsRef.current.add(id)
        );
        persist(seededMerged);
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
        const pendingOAuthRedirect =
          Platform.OS === 'web' &&
          typeof window !== 'undefined' &&
          (window.location.hash.includes('access_token') ||
            window.location.search.includes('code='));
        if (!pendingOAuthRedirect && stateRef.current.guestAccount?.isSignedIn) {
          persist({
            ...stateRef.current,
            guestAccount: {
              ...stateRef.current.guestAccount,
              isSignedIn: false,
            },
          });
        }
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

  // Web Push initial status (auto-enabled by default when permission is granted) & schedule sync
  useEffect(() => {
    if (!hydrated) return;
    getWebPushStatus()
      .then((status) => {
        setWebPushStatus(status);
        if (
          status === 'ready' &&
          stateRef.current.settings.notificationsEnabled &&
          Platform.OS === 'web' &&
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          enableWebPushForBrowser(stateRef.current)
            .then((res) => setWebPushStatus(res.status))
            .catch(() => {});
        }
      })
      .catch(() => {});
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

  const refreshCommunityBlueprints = useCallback(async () => {
    setIsLoadingBlueprints(true);
    try {
      const { blueprints } = await fetchCommunityBlueprints();
      setCommunityBlueprints(blueprints);
    } finally {
      setIsLoadingBlueprints(false);
    }
  }, []);

  const refreshPods = useCallback(async () => {
    if (!cloudUser?.id) {
      setMyPods([]);
      setOpenPods([]);
      return;
    }
    setIsLoadingPods(true);
    try {
      const todayKey = getTodayKey();
      const { myPods: nextMyPods, openPods: nextOpenPods } = await fetchPodsState(
        cloudUser.id,
        todayKey
      );
      setMyPods(nextMyPods);
      setOpenPods(nextOpenPods);

      // Deliver incoming cheers / nudges from teammates into the app notification bell once
      const curState = stateRef.current;
      // Seed pod_member silently when async pods finish loading on startup
      if (nextMyPods.length > 0 && !curState.unlockedMilestones?.pod_member) {
        const seededPods = applyMilestoneUnlocks(
          curState,
          nextMyPods.length,
          true
        ).state;
        Object.keys(seededPods.unlockedMilestones ?? {}).forEach((id) =>
          celebratedBadgeIdsRef.current.add(id)
        );
        if (seededPods !== curState) {
          persist(seededPods);
        }
      }
      const dict = getDict(curState.settings.language);
      const existingTitles = new Set(curState.notifications.map((n) => n.title));
      const newNotifs: AppNotification[] = [];

      nextMyPods.forEach((pod) => {
        pod.todayCheers
          .filter((c) => c.targetUserId === cloudUser.id && !seenPodCheerIdsRef.current.has(c.id))
          .forEach((c) => {
            seenPodCheerIdsRef.current.add(c.id);
            const title = dict.podsCheerNotifTitle(
              c.senderName,
              c.emoji,
              pod.title || pod.habitName
            );
            if (!existingTitles.has(title)) {
              newNotifs.push(
                makeNotif(
                  c.emoji === '👋' ? 'reminder' : 'milestone',
                  title,
                  dict.podsCheerNotifBody(c.emoji, curState.profile.name),
                  {
                    id: pod.id,
                    icon: pod.habitIcon,
                    color: pod.habitColor,
                  }
                )
              );
            }
          });
      });

      if (newNotifs.length > 0) {
        persist({
          ...curState,
          notifications: [...newNotifs, ...curState.notifications].slice(0, 30),
        });
      }
    } finally {
      setIsLoadingPods(false);
    }
  }, [cloudUser?.id, persist]);

  useEffect(() => {
    if (!hydrated) return;
    void refreshCommunityBlueprints();
  }, [hydrated, refreshCommunityBlueprints]);

  useEffect(() => {
    if (!hydrated) return;
    void refreshPods();
  }, [hydrated, cloudUser?.id, refreshPods]);

  // Keep user's today status, completion time, 7-day rhythm & streak synced across joined Micro-Pods
  useEffect(() => {
    if (!hydrated || !cloudUser?.id || myPods.length === 0) return;
    const todayKey = getTodayKey();
    const timer = setTimeout(() => {
      const payload = myPods.map((pod) => {
        const myMember = pod.members.find((m) => m.userId === cloudUser.id);
        const linkedHabit =
          state.habits.find((h) => h.id === myMember?.habitId) ||
          state.habits.find(
            (h) =>
              (pod.blueprintId && h.sourceBlueprintId === pod.blueprintId) ||
              h.name.trim().toLowerCase() === pod.habitName.trim().toLowerCase()
          );
        const telemetry = buildHabitPodTelemetry(state, linkedHabit, todayKey);
        return {
          podId: pod.id,
          ...telemetry,
          todayDateKey: todayKey,
        };
      });
      void syncPodMembersProgressOnCloud(
        cloudUser.id,
        state.profile.name,
        state.profile.avatarUrl,
        payload
      );
    }, 650);
    return () => clearTimeout(timer);
  }, [hydrated, cloudUser?.id, myPods.length, state.habits, state.logs, state.profile.name, state.profile.avatarUrl]);

  const createPodForHabit = useCallback(
    async ({
      habit,
      title,
      description,
      challengeDays,
      isOpen,
    }: {
      habit: Habit;
      title: string;
      description: string;
      challengeDays: PodChallengeDays;
      isOpen: boolean;
    }): Promise<{ podId?: string; inviteCode?: string; error?: string; requiresAuth?: boolean }> => {
      const dict = getDict(stateRef.current.settings.language);
      const activeUserId = await ensureActiveCloudUserId();
      if (!activeUserId) {
        return { error: dict.toastSessionExpired, requiresAuth: true };
      }
      const todayKey = getTodayKey();
      const telemetry = buildHabitPodTelemetry(stateRef.current, habit, todayKey);

      const res = await createMicroPodOnCloud({
        userId: activeUserId,
        displayName: stateRef.current.profile.name,
        avatarUrl: stateRef.current.profile.avatarUrl,
        title,
        description,
        challengeDays,
        isOpen,
        habit,
        currentStreak: telemetry.currentStreak,
        todayStatus: telemetry.todayStatus,
        todayDateKey: todayKey,
        completedAt: telemetry.completedAt,
        recentDays: telemetry.recentDays,
      });

      if (res.error || !res.inviteCode) {
        const msg = res.error || 'Could not create pod';
        showToast(msg);
        return { error: msg };
      }

      triggerHaptic('success');
      showToast(dict.podsCreatedToast(res.inviteCode));
      await refreshPods();
      return { podId: res.podId, inviteCode: res.inviteCode };
    },
    [ensureActiveCloudUserId, refreshPods, showToast, triggerHaptic]
  );

  const previewPodForJoin = useCallback(
    async (
      podIdOrCode: string
    ): Promise<{ pod?: MicroPod; willAutoAddHabit: boolean; alreadyMember: boolean }> => {
      const dict = getDict(stateRef.current.settings.language);
      const activeUserId = await ensureActiveCloudUserId();
      if (!activeUserId) {
        return { willAutoAddHabit: false, alreadyMember: false };
      }

      const lookup = await lookupPodForJoinOnCloud(podIdOrCode);
      if (lookup.errorCode === 'POD_NOT_FOUND' || !lookup.pod) {
        showToast(dict.podsNotFoundError);
        return { willAutoAddHabit: false, alreadyMember: false };
      }

      const pod = lookup.pod;
      const alreadyMember = myPods.some((p) => p.id === pod.id);
      const hasMatchingHabit = stateRef.current.habits.some(
        (h) =>
          !h.archived &&
          ((pod.blueprintId && h.sourceBlueprintId === pod.blueprintId) ||
            h.name.trim().toLowerCase() === pod.habitName.trim().toLowerCase())
      );

      return { pod, willAutoAddHabit: !hasMatchingHabit, alreadyMember };
    },
    [ensureActiveCloudUserId, myPods, showToast]
  );

  const joinPod = useCallback(
    async (podIdOrCode: string): Promise<{ ok: boolean; podId?: string }> => {
      const dict = getDict(stateRef.current.settings.language);
      const activeUserId = await ensureActiveCloudUserId();
      if (!activeUserId) {
        return { ok: false };
      }

      const lookup = await lookupPodForJoinOnCloud(podIdOrCode);
      if (lookup.errorCode === 'POD_NOT_FOUND' || !lookup.pod) {
        showToast(dict.podsNotFoundError);
        return { ok: false };
      }

      const targetPod = lookup.pod;
      const todayKey = getTodayKey();
      const curState = stateRef.current;

      // Check for an existing matching habit; otherwise auto-adopt the pod's shared habit!
      let linkedHabit = curState.habits.find(
        (h) =>
          !h.archived &&
          ((targetPod.blueprintId && h.sourceBlueprintId === targetPod.blueprintId) ||
            h.name.trim().toLowerCase() === targetPod.habitName.trim().toLowerCase())
      );

      let didAutoAddHabit = false;
      if (!linkedHabit) {
        linkedHabit = {
          id: `h_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          name: targetPod.habitName,
          icon: targetPod.habitIcon,
          color: targetPod.habitColor,
          type: targetPod.habitType,
          target: targetPod.habitTarget,
          unit: targetPod.habitUnit,
          timeOfDay: targetPod.habitTimeOfDay,
          time: targetPod.habitTime,
          duration: targetPod.habitDuration,
          note: targetPod.description || '',
          days: targetPod.habitDays,
          createdAt: todayKey,
          archived: false,
          visibility: 'community',
          sourceBlueprintId: targetPod.blueprintId,
          syncStatus: 'synced',
        };
        didAutoAddHabit = true;
      }

      const telemetry = buildHabitPodTelemetry(
        curState,
        didAutoAddHabit ? undefined : linkedHabit,
        todayKey
      );

      const res = await joinMicroPodOnCloud({
        userId: activeUserId,
        displayName: curState.profile.name,
        avatarUrl: curState.profile.avatarUrl,
        podId: targetPod.id,
        matchedHabitId: linkedHabit.id,
        currentStreak: didAutoAddHabit ? 0 : telemetry.currentStreak,
        todayStatus: didAutoAddHabit ? 'pending' : telemetry.todayStatus,
        todayDateKey: todayKey,
        completedAt: didAutoAddHabit ? undefined : telemetry.completedAt,
        recentDays: didAutoAddHabit ? { [todayKey]: 'pending' } : telemetry.recentDays,
      });

      if (res.errorCode === 'POD_FULL') {
        showToast(dict.podsFullError);
        return { ok: false };
      }
      if (res.errorCode === 'POD_NOT_FOUND' || res.error) {
        showToast(res.errorCode === 'POD_NOT_FOUND' ? dict.podsNotFoundError : res.error || dict.podsNotFoundError);
        return { ok: false };
      }

      if (didAutoAddHabit) {
        const pastKeys = collectPastSlotKeys([linkedHabit], getNowTimeStr());
        const firedReminderKeys =
          pastKeys.length > 0
            ? mergeFiredReminderKeys(curState.firedReminderKeys, todayKey, pastKeys)
            : curState.firedReminderKeys;
        persist({
          ...curState,
          habits: [...curState.habits, linkedHabit],
          firedReminderKeys,
        });
        await pushHabitToCloud(activeUserId, linkedHabit);
      }

      triggerHaptic('success');
      showToast(
        didAutoAddHabit
          ? dict.podsAutoHabitJoinedToast(linkedHabit.name)
          : dict.podsJoinedToast
      );
      await refreshPods();
      return { ok: true, podId: targetPod.id };
    },
    [ensureActiveCloudUserId, persist, refreshPods, showToast, triggerHaptic]
  );

  const leavePod = useCallback(
    async (podId: string) => {
      if (!cloudUser?.id) return;
      const dict = getDict(stateRef.current.settings.language);
      const res = await leaveMicroPodOnCloud(cloudUser.id, podId);
      if (res.error) {
        showToast(res.error);
        return;
      }
      triggerHaptic('light');
      showToast(dict.podsLeftToast);
      await refreshPods();
    },
    [cloudUser?.id, refreshPods, showToast, triggerHaptic]
  );

  const deletePod = useCallback(
    async (podId: string): Promise<boolean> => {
      if (!cloudUser?.id) return false;
      const dict = getDict(stateRef.current.settings.language);
      const res = await deletePodOnCloud(cloudUser.id, podId);
      if (res.error) {
        showToast(res.error);
        return false;
      }
      triggerHaptic('light');
      showToast(dict.podsDeletedToast);
      setMyPods((prev) => prev.filter((p) => p.id !== podId));
      await refreshPods();
      return true;
    },
    [cloudUser?.id, refreshPods, showToast, triggerHaptic]
  );

  const cheerPodMember = useCallback(
    async (
      podId: string,
      targetUserId: string,
      targetName: string,
      emoji: PodCheerEmoji
    ) => {
      if (!cloudUser?.id) return;
      const dict = getDict(stateRef.current.settings.language);
      const todayKey = getTodayKey();
      const senderName =
        stateRef.current.profile.name.trim() ||
        stateRef.current.guestAccount?.userEmail?.split('@')[0] ||
        'Teammate';
      const res = await sendPodCheerOnCloud({
        podId,
        senderId: cloudUser.id,
        senderName,
        targetUserId,
        emoji,
        dateKey: todayKey,
      });

      if (res.alreadyCheered) {
        showToast(dict.podsAlreadyCheered);
        return;
      }
      if (res.error) {
        showToast(res.error);
        return;
      }

      triggerHaptic('success');
      showToast(
        emoji === '👋'
          ? dict.podsNudgeSentToast(targetName)
          : dict.podsCheerSentToast(targetName, emoji)
      );
      void dispatchPodCheerWebPush({
        podId,
        targetUserId,
        senderName,
        emoji,
      });
      setMyPods((prev) =>
        prev.map((pod) =>
          pod.id !== podId
            ? pod
            : {
                ...pod,
                todayCheers: [
                  ...pod.todayCheers,
                  {
                    id: `local_${Date.now()}`,
                    podId,
                    senderId: cloudUser.id,
                    senderName,
                    targetUserId,
                    emoji,
                    dateKey: todayKey,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
        )
      );
    },
    [cloudUser?.id, showToast, triggerHaptic]
  );

  const postPodNote = useCallback(
    async (podId: string, content: string): Promise<boolean> => {
      const dict = getDict(stateRef.current.settings.language);
      if (!cloudUser?.id) {
        requestAccountPrompt('community', true);
        return false;
      }
      const trimmed = content.trim().slice(0, 200);
      if (!trimmed) return false;

      const todayKey = getTodayKey();
      const targetPod = myPods.find((p) => p.id === podId);
      const me = targetPod?.members.find((m) => m.userId === cloudUser.id);
      const statusSnapshot: PodDayStatus = me?.todayStatus ?? 'pending';
      const authorName =
        stateRef.current.profile.name.trim() ||
        stateRef.current.guestAccount?.userEmail?.split('@')[0] ||
        'Teammate';

      const res = await postPodNoteOnCloud({
        podId,
        userId: cloudUser.id,
        authorName,
        authorAvatarUrl: stateRef.current.profile.avatarUrl,
        dateKey: todayKey,
        statusSnapshot,
        content: trimmed,
      });

      if (res.rateLimited) {
        showToast(dict.podsJournalRateLimit);
        return false;
      }
      if (res.error || !res.note) {
        showToast(res.error || 'Could not post note');
        return false;
      }

      triggerHaptic('light');
      showToast(dict.podsJournalPostedToast);
      void dispatchPodNoteWebPush({
        podId,
        senderName: authorName,
        notePreview: trimmed,
      });
      setMyPods((prev) =>
        prev.map((pod) =>
          pod.id !== podId ? pod : { ...pod, notes: [res.note!, ...pod.notes] }
        )
      );
      return true;
    },
    [cloudUser?.id, myPods, requestAccountPrompt, showToast, triggerHaptic]
  );

  const togglePodNoteCheer = useCallback(
    async (podId: string, noteId: string) => {
      if (!cloudUser?.id) {
        requestAccountPrompt('community', true);
        return;
      }
      const targetNote = myPods
        .find((p) => p.id === podId)
        ?.notes.find((n) => n.id === noteId);
      if (!targetNote) return;
      const currentlyCheered = targetNote.cheeredByMe;

      triggerHaptic('light');
      setMyPods((prev) =>
        prev.map((pod) =>
          pod.id !== podId
            ? pod
            : {
                ...pod,
                notes: pod.notes.map((n) =>
                  n.id !== noteId
                    ? n
                    : {
                        ...n,
                        cheeredByMe: !currentlyCheered,
                        cheerCount: Math.max(
                          0,
                          n.cheerCount + (currentlyCheered ? -1 : 1)
                        ),
                      }
                ),
              }
        )
      );

      const res = await togglePodNoteCheerOnCloud(
        noteId,
        cloudUser.id,
        currentlyCheered
      );
      if (res.error) {
        setMyPods((prev) =>
          prev.map((pod) =>
            pod.id !== podId
              ? pod
              : {
                  ...pod,
                  notes: pod.notes.map((n) =>
                    n.id !== noteId
                      ? n
                      : {
                          ...n,
                          cheeredByMe: currentlyCheered,
                          cheerCount: targetNote.cheerCount,
                        }
                  ),
                }
          )
        );
        showToast(res.error);
      }
    },
    [cloudUser?.id, myPods, requestAccountPrompt, showToast, triggerHaptic]
  );

  const syncNowWithCloud = useCallback(async () => {
    const activeUserId = await ensureActiveCloudUserId();
    if (!activeUserId) return;
    const session = supabase ? (await supabase.auth.getSession()).data.session : null;
    await runCloudSyncForSession(
      activeUserId,
      cloudUser?.email ?? session?.user?.email,
      cloudUser?.displayName ??
        session?.user?.user_metadata?.full_name ??
        session?.user?.user_metadata?.name,
      cloudUser?.avatarUrl ??
        session?.user?.user_metadata?.avatar_url ??
        session?.user?.user_metadata?.picture,
      true
    );
  }, [cloudUser, ensureActiveCloudUserId, runCloudSyncForSession]);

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
    () =>
      getThemePalette(
        effectiveDarkMode,
        state.settings.liquidGlass,
        state.settings.colorTheme ?? 'apricot'
      ),
    [effectiveDarkMode, state.settings.liquidGlass, state.settings.colorTheme]
  );

  const value = useMemo<KoraContextValue>(
    () => ({
      state,
      hydrated,
      theme,
      activeHabits,
      archivedHabits,
      masteredHabits,
      getAutonomyProgress,
      startAutonomyChallenge,
      graduateHabit,
      reactivateMasteredHabit,
      unreadNotifications,
      nextReminder,
      isGuestMode,
      guestHabitLimit,
      canCreateMoreHabits,
      accountPromptTrigger,
      requestAccountPrompt,
      dismissAccountPrompt,
      selectedDateKey,
      setSelectedDateKey,
      undoQuickCompletion,
      showToast,
      celebration,
      dismissCelebration,
      getScheduledHabitsForDate,
      getLog,
      isHabitCompleted,
      getDayStats,
      getOverallStreak,
      getBestOverallStreak,
      getHabitStreak,
      getHabitBestStreak,
      getHabit30DayRate,
      streakShields,
      isYesterdayAtRisk,
      protectYesterdayWithShield,
      toggleCheckin,
      incrementHabit,
      changeHabitSlot,
      toggleSkipHabit,
      completeHabitLite,
      logHabitMoodNote,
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
      setColorTheme,
      toggleLiquidGlass,
      toggleNotifications,
      toggleNotificationSound,
      setNotificationSoundId,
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
      communityBlueprints,
      isLoadingBlueprints,
      refreshCommunityBlueprints,
      currentUserId: cloudUser?.id,
      myPods,
      openPods,
      isLoadingPods,
      refreshPods,
      createPodForHabit,
      previewPodForJoin,
      joinPod,
      leavePod,
      deletePod,
      cheerPodMember,
      postPodNote,
      togglePodNoteCheer,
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
      masteredHabits,
      getAutonomyProgress,
      startAutonomyChallenge,
      graduateHabit,
      reactivateMasteredHabit,
      unreadNotifications,
      nextReminder,
      isGuestMode,
      guestHabitLimit,
      canCreateMoreHabits,
      accountPromptTrigger,
      requestAccountPrompt,
      dismissAccountPrompt,
      selectedDateKey,
      undoQuickCompletion,
      showToast,
      celebration,
      dismissCelebration,
      getScheduledHabitsForDate,
      getLog,
      isHabitCompleted,
      getDayStats,
      getOverallStreak,
      getBestOverallStreak,
      getHabitStreak,
      getHabitBestStreak,
      getHabit30DayRate,
      streakShields,
      isYesterdayAtRisk,
      protectYesterdayWithShield,
      toggleCheckin,
      incrementHabit,
      changeHabitSlot,
      toggleSkipHabit,
      completeHabitLite,
      logHabitMoodNote,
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
      setColorTheme,
      toggleLiquidGlass,
      toggleNotifications,
      toggleNotificationSound,
      setNotificationSoundId,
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
      communityBlueprints,
      isLoadingBlueprints,
      refreshCommunityBlueprints,
      cloudUser?.id,
      myPods,
      openPods,
      isLoadingPods,
      refreshPods,
      createPodForHabit,
      previewPodForJoin,
      joinPod,
      leavePod,
      deletePod,
      cheerPodMember,
      postPodNote,
      togglePodNoteCheer,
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

  const toastValue = useMemo<KoraToastContextValue>(
    () => ({
      toastMessage,
      quickCompletionName,
      undoQuickCompletion,
      showToast,
      dismissToast,
    }),
    [toastMessage, quickCompletionName, undoQuickCompletion, showToast, dismissToast]
  );

  return (
    <KoraThemeContext.Provider value={theme}>
      <KoraClockContext.Provider value={nowTime}>
        <KoraToastContext.Provider value={toastValue}>
          <KoraContext.Provider value={value}>{children}</KoraContext.Provider>
        </KoraToastContext.Provider>
      </KoraClockContext.Provider>
    </KoraThemeContext.Provider>
  );
};

export function useKora(): KoraContextValue {
  const ctx = useContext(KoraContext);
  if (!ctx) throw new Error('useKora must be used inside KoraProvider');
  return ctx;
}

export function useKoraTheme(): ThemePalette {
  const ctx = useContext(KoraThemeContext);
  if (!ctx) throw new Error('useKoraTheme must be used inside KoraProvider');
  return ctx;
}

export function useKoraNowTime(): string {
  return useContext(KoraClockContext);
}

export function useKoraToast(): KoraToastContextValue {
  const ctx = useContext(KoraToastContext);
  if (!ctx) throw new Error('useKoraToast must be used inside KoraProvider');
  return ctx;
}

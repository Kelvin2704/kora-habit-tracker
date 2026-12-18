import { Platform } from 'react-native';
import {
  AppState,
  FocusGoal,
  GoalType,
  Habit,
  HabitLog,
  Language,
  LogsByDate,
  ThemeMode,
  TimeOfDay,
} from '../types/habit';
import { supabase } from './supabase';

interface DbProfileRow {
  user_id: string;
  display_name: string;
  focus_goal: string;
  avatar_url?: string | null;
  bio?: string | null;
  onboarding_completed: boolean;
  theme_mode: string;
  liquid_glass: boolean;
  haptics_enabled: boolean;
  reminder_time: string;
  notifications_enabled: boolean;
  language: string;
  profile_created_at: string;
  timezone_offset_minutes: number;
  updated_at?: string;
}

interface DbHabitRow {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  type: string;
  target: number;
  unit: string;
  time_of_day: string;
  habit_time: string;
  duration: number;
  note: string;
  days: number[];
  created_at_key: string | null;
  archived: boolean;
  category: string | null;
  template_id: string | null;
  distribute_evenly: boolean;
  active_window_start: string | null;
  active_window_end: string | null;
  reminder_slots: string[] | null;
  reminder_enabled: boolean;
  visibility: string;
  source_blueprint_id: string | null;
}

interface DbLogRow {
  user_id: string;
  date_key: string;
  habit_id: string;
  value: number;
  skipped: boolean;
  slot_values: Record<string, number> | null;
  slot_goal: number | null;
  updated_at: string;
}

function dbToHabit(row: DbHabitRow): Habit {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    type: (row.type === 'counter' ? 'counter' : 'checkin') as GoalType,
    target: row.target ?? 1,
    unit: row.unit ?? '',
    timeOfDay: (['Anytime', 'Morning', 'Afternoon', 'Evening'].includes(row.time_of_day)
      ? row.time_of_day
      : 'Anytime') as TimeOfDay,
    time: row.habit_time || '08:00',
    duration: row.duration ?? 15,
    note: row.note ?? '',
    days: Array.isArray(row.days) ? row.days : [0, 1, 2, 3, 4, 5, 6],
    createdAt: row.created_at_key ?? undefined,
    archived: Boolean(row.archived),
    category: (row.category as FocusGoal | null) ?? undefined,
    templateId: row.template_id ?? undefined,
    distributeEvenly: Boolean(row.distribute_evenly),
    activeWindowStart: row.active_window_start ?? undefined,
    activeWindowEnd: row.active_window_end ?? undefined,
    reminderSlots: Array.isArray(row.reminder_slots) ? row.reminder_slots : undefined,
    reminderEnabled: row.reminder_enabled !== false,
    visibility: row.visibility === 'community' ? 'community' : 'private',
    sourceBlueprintId: row.source_blueprint_id ?? undefined,
    syncStatus: 'synced',
  };
}

function habitToDb(userId: string, h: Habit): DbHabitRow {
  return {
    id: h.id,
    user_id: userId,
    name: h.name,
    icon: h.icon,
    color: h.color,
    type: h.type,
    target: h.target,
    unit: h.unit ?? '',
    time_of_day: h.timeOfDay,
    habit_time: h.time || '08:00',
    duration: h.duration ?? 15,
    note: h.note ?? '',
    days: h.days,
    created_at_key: h.createdAt ?? null,
    archived: Boolean(h.archived),
    category: h.category ?? null,
    template_id: h.templateId ?? null,
    distribute_evenly: Boolean(h.distributeEvenly),
    active_window_start: h.activeWindowStart ?? null,
    active_window_end: h.activeWindowEnd ?? null,
    reminder_slots: h.reminderSlots ?? null,
    reminder_enabled: h.reminderEnabled !== false,
    visibility: h.visibility ?? 'private',
    source_blueprint_id: h.sourceBlueprintId ?? null,
  };
}

export async function signInWithGoogleOAuth(): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const redirectTo =
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? window.location.origin
      : undefined;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: redirectTo ? { redirectTo } : undefined,
  });
  return error ? { error: error.message } : {};
}

export async function signInWithGoogleIdToken(
  token: string,
  nonce?: string
): Promise<{ userId?: string; email?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'google',
    token,
    nonce,
  });
  if (error) return { error: error.message };
  return {
    userId: data.user?.id,
    email: data.user?.email ?? undefined,
  };
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<{ userId?: string; email?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) return { error: error.message };
  return {
    userId: data.user?.id,
    email: data.user?.email ?? email.trim(),
  };
}

export async function signUpWithEmailPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<{ userId?: string; email?: string; needsConfirmation?: boolean; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: displayName?.trim() ? { full_name: displayName.trim() } : undefined,
      emailRedirectTo:
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? window.location.origin
          : undefined,
    },
  });
  if (error) return { error: error.message };
  const hasSession = Boolean(data.session);
  return {
    userId: data.user?.id,
    email: data.user?.email ?? email.trim(),
    needsConfirmation: !hasSession,
  };
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut().catch(() => {});
}

export async function syncLocalToCloud(
  userId: string,
  userEmail: string | undefined,
  localState: AppState,
  fallbackDisplayName?: string,
  fallbackAvatarUrl?: string
): Promise<{ mergedState: AppState; syncedHabitCount: number; error?: string }> {
  if (!supabase) {
    return { mergedState: localState, syncedHabitCount: 0, error: 'Supabase not configured' };
  }

  try {
    const [profileRes, habitsRes, logsRes] = await Promise.all([
      supabase
        .from('kora_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle(),
      supabase.from('kora_habits').select('*').eq('user_id', userId),
      supabase.from('kora_logs').select('*').eq('user_id', userId),
    ]);

    if (profileRes.error) return { mergedState: localState, syncedHabitCount: 0, error: profileRes.error.message };
    if (habitsRes.error) return { mergedState: localState, syncedHabitCount: 0, error: habitsRes.error.message };
    if (logsRes.error) return { mergedState: localState, syncedHabitCount: 0, error: logsRes.error.message };

    const remoteProfile = profileRes.data as DbProfileRow | null;
    const remoteHabits = (habitsRes.data as DbHabitRow[] | null) ?? [];
    const remoteLogs = (logsRes.data as DbLogRow[] | null) ?? [];

    const previousUserId = localState.guestAccount?.userId;
    const isSwitchingAccount = Boolean(previousUserId && previousUserId !== userId);

    // 1. Merge Habits (id-keyed; never leak habits across different signed-in accounts)
    const habitMap = new Map<string, Habit>();
    remoteHabits.forEach((row) => {
      habitMap.set(row.id, dbToHabit(row));
    });
    const habitsToUpsert: Habit[] = [];
    if (!isSwitchingAccount) {
      localState.habits.forEach((localHabit) => {
        const existingRemote = habitMap.get(localHabit.id);
        // If a leftover habit was marked synced to another session and isn't in this user's cloud, drop it
        if (!existingRemote && localHabit.syncStatus === 'synced') {
          return;
        }
        if (!existingRemote || localHabit.syncStatus !== 'synced') {
          const syncedHabit: Habit = { ...localHabit, syncStatus: 'synced' };
          habitMap.set(localHabit.id, syncedHabit);
          habitsToUpsert.push(syncedHabit);
        }
      });
    }

    if (habitsToUpsert.length > 0) {
      const { error } = await supabase
        .from('kora_habits')
        .upsert(habitsToUpsert.map((h) => habitToDb(userId, h)), {
          onConflict: 'user_id,id',
        });
      if (error) {
        return { mergedState: localState, syncedHabitCount: 0, error: error.message };
      }
    }

    const mergedHabits = Array.from(habitMap.values());

    // 2. Merge Logs (dateKey + habitId, keep newer updatedAt or richer value)
    const mergedLogs: LogsByDate = {};
    const remoteLogKeyMap = new Map<string, DbLogRow>();

    remoteLogs.forEach((row) => {
      remoteLogKeyMap.set(`${row.date_key}::${row.habit_id}`, row);
      if (!mergedLogs[row.date_key]) mergedLogs[row.date_key] = {};
      mergedLogs[row.date_key][row.habit_id] = {
        value: row.value,
        skipped: row.skipped,
        updatedAt: row.updated_at,
        slotValues: row.slot_values ?? undefined,
        slotGoal: row.slot_goal ?? undefined,
      };
    });

    const logsToUpsert: DbLogRow[] = [];
    if (!isSwitchingAccount) {
      Object.entries(localState.logs).forEach(([dateKey, dayMap]) => {
        if (!mergedLogs[dateKey]) mergedLogs[dateKey] = {};
        Object.entries(dayMap).forEach(([habitId, localLog]) => {
          if (!habitMap.has(habitId)) return;
          const remoteRow = remoteLogKeyMap.get(`${dateKey}::${habitId}`);
          const localUpdated = localLog.updatedAt ?? '';
          const remoteUpdated = remoteRow?.updated_at ?? '';
          const localWins =
            !remoteRow ||
            (localUpdated && (!remoteUpdated || localUpdated >= remoteUpdated)) ||
            (!localUpdated && localLog.value > remoteRow.value);

          if (localWins) {
            mergedLogs[dateKey][habitId] = localLog;
            logsToUpsert.push({
              user_id: userId,
              date_key: dateKey,
              habit_id: habitId,
              value: localLog.value,
              skipped: localLog.skipped,
              slot_values: localLog.slotValues ?? null,
              slot_goal: localLog.slotGoal ?? null,
              updated_at: localLog.updatedAt || new Date().toISOString(),
            });
          }
        });
      });
    }

    if (logsToUpsert.length > 0) {
      const { error } = await supabase
        .from('kora_logs')
        .upsert(logsToUpsert, { onConflict: 'user_id,date_key,habit_id' });
      if (error) {
        return { mergedState: localState, syncedHabitCount: 0, error: error.message };
      }
    }

    // 3. Merge Profile & Settings
    const resolvedName = isSwitchingAccount
      ? remoteProfile?.display_name?.trim() || fallbackDisplayName?.trim() || ''
      : localState.profile.name.trim() ||
        remoteProfile?.display_name?.trim() ||
        fallbackDisplayName?.trim() ||
        '';
    const resolvedAvatarUrl = isSwitchingAccount
      ? remoteProfile?.avatar_url?.trim() || fallbackAvatarUrl?.trim() || undefined
      : localState.profile.avatarUrl?.trim() ||
        remoteProfile?.avatar_url?.trim() ||
        fallbackAvatarUrl?.trim() ||
        undefined;
    const resolvedBio = isSwitchingAccount
      ? remoteProfile?.bio?.trim() || ''
      : localState.profile.bio?.trim() || remoteProfile?.bio?.trim() || '';
    const resolvedGoal = (
      isSwitchingAccount
        ? remoteProfile?.focus_goal || 'balance'
        : localState.profile.focusGoal || remoteProfile?.focus_goal || 'balance'
    ) as FocusGoal;
    const resolvedOnboarding = isSwitchingAccount
      ? remoteProfile !== null
        ? Boolean(remoteProfile.onboarding_completed)
        : localState.profile.onboardingCompleted
      : localState.profile.onboardingCompleted || Boolean(remoteProfile?.onboarding_completed);
    const resolvedCreatedAt =
      localState.profile.createdAt && remoteProfile?.profile_created_at
        ? localState.profile.createdAt < remoteProfile.profile_created_at
          ? localState.profile.createdAt
          : remoteProfile.profile_created_at
        : localState.profile.createdAt || remoteProfile?.profile_created_at || new Date().toISOString().slice(0, 10);

    const resolvedThemeMode = (localState.settings.themeMode ||
      remoteProfile?.theme_mode ||
      'system') as ThemeMode;
    const resolvedLanguage = (localState.settings.language ||
      remoteProfile?.language ||
      'vi') as Language;

    const tzOffset = new Date().getTimezoneOffset();
    const { error: profErr } = await supabase.from('kora_profiles').upsert(
      {
        user_id: userId,
        display_name: resolvedName,
        focus_goal: resolvedGoal,
        avatar_url: resolvedAvatarUrl ?? null,
        bio: resolvedBio,
        onboarding_completed: resolvedOnboarding,
        theme_mode: resolvedThemeMode,
        liquid_glass: localState.settings.liquidGlass,
        haptics_enabled: localState.settings.hapticsEnabled,
        reminder_time: localState.settings.reminderTime || remoteProfile?.reminder_time || '08:00',
        notifications_enabled: localState.settings.notificationsEnabled,
        language: resolvedLanguage,
        profile_created_at: resolvedCreatedAt,
        timezone_offset_minutes: tzOffset,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    if (profErr) {
      return { mergedState: localState, syncedHabitCount: 0, error: profErr.message };
    }

    const mergedState: AppState = {
      ...localState,
      profile: {
        ...localState.profile,
        name: resolvedName,
        focusGoal: resolvedGoal,
        avatarUrl: resolvedAvatarUrl,
        bio: resolvedBio,
        onboardingCompleted: resolvedOnboarding,
        createdAt: resolvedCreatedAt,
      },
      habits: mergedHabits,
      logs: mergedLogs,
      settings: {
        ...localState.settings,
        themeMode: resolvedThemeMode,
        language: resolvedLanguage,
      },
      guestAccount: {
        ...(localState.guestAccount ?? {}),
        isSignedIn: true,
        userId,
        userEmail,
        avatarUrl: fallbackAvatarUrl?.trim() || (isSwitchingAccount ? undefined : localState.guestAccount?.avatarUrl),
      },
    };

    return {
      mergedState,
      syncedHabitCount: mergedHabits.filter((h) => !h.archived).length,
    };
  } catch (err) {
    return {
      mergedState: localState,
      syncedHabitCount: 0,
      error: err instanceof Error ? err.message : 'Sync failed',
    };
  }
}

export async function pushHabitToCloud(userId: string, habit: Habit): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('kora_habits')
    .upsert(habitToDb(userId, habit), { onConflict: 'user_id,id' })
    .then(() => {});
}

export async function deleteHabitFromCloud(userId: string, habitId: string): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('kora_habits')
    .delete()
    .eq('user_id', userId)
    .eq('id', habitId)
    .then(() => {});
}

export async function pushLogToCloud(
  userId: string,
  dateKey: string,
  habitId: string,
  log: HabitLog
): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('kora_logs')
    .upsert(
      {
        user_id: userId,
        date_key: dateKey,
        habit_id: habitId,
        value: log.value,
        skipped: log.skipped,
        slot_values: log.slotValues ?? null,
        slot_goal: log.slotGoal ?? null,
        updated_at: log.updatedAt || new Date().toISOString(),
      },
      { onConflict: 'user_id,date_key,habit_id' }
    )
    .then(() => {});
}

export async function pushProfileSettingsToCloud(
  userId: string,
  state: AppState
): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('kora_profiles')
    .upsert(
      {
        user_id: userId,
        display_name: state.profile.name.trim(),
        focus_goal: state.profile.focusGoal,
        avatar_url: state.profile.avatarUrl ?? null,
        bio: state.profile.bio?.trim() ?? '',
        onboarding_completed: state.profile.onboardingCompleted,
        theme_mode: state.settings.themeMode ?? 'system',
        liquid_glass: state.settings.liquidGlass,
        haptics_enabled: state.settings.hapticsEnabled,
        reminder_time: state.settings.reminderTime,
        notifications_enabled: state.settings.notificationsEnabled,
        language: state.settings.language,
        profile_created_at: state.profile.createdAt,
        timezone_offset_minutes: new Date().getTimezoneOffset(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .then(() => {});
}

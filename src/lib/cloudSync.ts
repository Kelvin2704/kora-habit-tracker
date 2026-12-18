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

export type CloudSyncMode = 'auto' | 'cloud_only' | 'merge_guest';

export type SyncLocalToCloudResult =
  | {
      kind: 'synced';
      mergedState: AppState;
      syncedHabitCount: number;
      error?: string;
    }
  | {
      kind: 'needs_choice';
      remoteDisplayName: string;
      remoteHabitCount: number;
      guestHabitCount: number;
    };

function normalizeHabitMatchKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function findMatchingHabit(candidate: Habit, existingList: Habit[]): Habit | undefined {
  const byId = existingList.find((h) => h.id === candidate.id);
  if (byId) return byId;
  if (candidate.templateId) {
    const byTpl = existingList.find(
      (h) => h.templateId && h.templateId === candidate.templateId
    );
    if (byTpl) return byTpl;
  }
  const candName = normalizeHabitMatchKey(candidate.name);
  return existingList.find(
    (h) =>
      normalizeHabitMatchKey(h.name) === candName &&
      h.time === candidate.time &&
      h.timeOfDay === candidate.timeOfDay
  );
}

export async function syncLocalToCloud(
  userId: string,
  userEmail: string | undefined,
  localState: AppState,
  fallbackDisplayName?: string,
  fallbackAvatarUrl?: string,
  mode: CloudSyncMode = 'auto'
): Promise<SyncLocalToCloudResult> {
  if (!supabase) {
    return {
      kind: 'synced',
      mergedState: localState,
      syncedHabitCount: 0,
      error: 'Supabase not configured',
    };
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

    if (profileRes.error) {
      return { kind: 'synced', mergedState: localState, syncedHabitCount: 0, error: profileRes.error.message };
    }
    if (habitsRes.error) {
      return { kind: 'synced', mergedState: localState, syncedHabitCount: 0, error: habitsRes.error.message };
    }
    if (logsRes.error) {
      return { kind: 'synced', mergedState: localState, syncedHabitCount: 0, error: logsRes.error.message };
    }

    const remoteProfile = profileRes.data as DbProfileRow | null;
    const remoteHabits = (habitsRes.data as DbHabitRow[] | null) ?? [];
    const remoteLogs = (logsRes.data as DbLogRow[] | null) ?? [];

    const previousUserId = localState.guestAccount?.userId;
    const isSwitchingAccount = Boolean(previousUserId && previousUserId !== userId);
    const sameSignedInUser = Boolean(previousUserId && previousUserId === userId);
    const existingCloudAccount = remoteProfile !== null || remoteHabits.length > 0;

    // Only habits genuinely created in Guest mode (never synced to another account) can be guest candidates
    const guestHabits = isSwitchingAccount
      ? []
      : localState.habits.filter((h) => h.syncStatus !== 'synced');

    // Constraint B: If signing into an existing cloud account while having guest-created habits, pause and ask!
    if (
      mode === 'auto' &&
      !sameSignedInUser &&
      !isSwitchingAccount &&
      existingCloudAccount &&
      guestHabits.length > 0
    ) {
      return {
        kind: 'needs_choice',
        remoteDisplayName:
          remoteProfile?.display_name?.trim() ||
          fallbackDisplayName?.trim() ||
          userEmail ||
          '',
        remoteHabitCount: remoteHabits.filter((h) => !h.archived).length,
        guestHabitCount: guestHabits.length,
      };
    }

    const shouldMergeGuestData =
      !isSwitchingAccount &&
      (sameSignedInUser || mode === 'merge_guest' || !existingCloudAccount);

    const useRemoteIdentityOnly =
      isSwitchingAccount || (existingCloudAccount && mode === 'cloud_only') || (existingCloudAccount && !sameSignedInUser && guestHabits.length === 0);

    // 1. Merge Habits with deduplication (id, templateId, or normalized name + schedule)
    const habitMap = new Map<string, Habit>();
    remoteHabits.forEach((row) => {
      habitMap.set(row.id, dbToHabit(row));
    });

    const localIdToMergedId = new Map<string, string>();
    const habitsToUpsert: Habit[] = [];

    if (shouldMergeGuestData) {
      const sourceLocalHabits = sameSignedInUser ? localState.habits : guestHabits;
      sourceLocalHabits.forEach((localHabit) => {
        const existingList = Array.from(habitMap.values());
        const exactById = habitMap.get(localHabit.id);

        if (exactById) {
          localIdToMergedId.set(localHabit.id, exactById.id);
          if (localHabit.syncStatus !== 'synced') {
            const syncedHabit: Habit = { ...localHabit, syncStatus: 'synced' };
            habitMap.set(localHabit.id, syncedHabit);
            habitsToUpsert.push(syncedHabit);
          }
          return;
        }

        // Drop orphaned synced habits from another session
        if (localHabit.syncStatus === 'synced') {
          return;
        }

        // Constraint C: Deduplicate against existing cloud habits by templateId or normalized name + slot
        const matchedDuplicate = findMatchingHabit(localHabit, existingList);
        if (matchedDuplicate) {
          localIdToMergedId.set(localHabit.id, matchedDuplicate.id);
          return;
        }

        const syncedHabit: Habit = { ...localHabit, syncStatus: 'synced' };
        habitMap.set(localHabit.id, syncedHabit);
        localIdToMergedId.set(localHabit.id, syncedHabit.id);
        habitsToUpsert.push(syncedHabit);
      });
    }

    if (habitsToUpsert.length > 0) {
      const { error } = await supabase
        .from('kora_habits')
        .upsert(habitsToUpsert.map((h) => habitToDb(userId, h)), {
          onConflict: 'user_id,id',
        });
      if (error) {
        return { kind: 'synced', mergedState: localState, syncedHabitCount: 0, error: error.message };
      }
    }

    const mergedHabits = Array.from(habitMap.values());

    // 2. Merge Logs (dateKey + mapped habitId, keep newer updatedAt or richer value)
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
    if (shouldMergeGuestData) {
      Object.entries(localState.logs).forEach(([dateKey, dayMap]) => {
        if (!mergedLogs[dateKey]) mergedLogs[dateKey] = {};
        Object.entries(dayMap).forEach(([habitId, localLog]) => {
          const targetHabitId = localIdToMergedId.get(habitId) ?? (habitMap.has(habitId) ? habitId : undefined);
          if (!targetHabitId || !habitMap.has(targetHabitId)) return;

          const remoteRow = remoteLogKeyMap.get(`${dateKey}::${targetHabitId}`);
          const localUpdated = localLog.updatedAt ?? '';
          const remoteUpdated = remoteRow?.updated_at ?? '';
          const localWins =
            !remoteRow ||
            (localUpdated && (!remoteUpdated || localUpdated >= remoteUpdated)) ||
            (!localUpdated && localLog.value > remoteRow.value);

          if (localWins) {
            mergedLogs[dateKey][targetHabitId] = localLog;
            logsToUpsert.push({
              user_id: userId,
              date_key: dateKey,
              habit_id: targetHabitId,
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
        return { kind: 'synced', mergedState: localState, syncedHabitCount: 0, error: error.message };
      }
    }

    // 3. Merge Profile & Settings
    const resolvedName = useRemoteIdentityOnly
      ? remoteProfile?.display_name?.trim() || fallbackDisplayName?.trim() || ''
      : localState.profile.name.trim() ||
        remoteProfile?.display_name?.trim() ||
        fallbackDisplayName?.trim() ||
        '';
    const resolvedAvatarUrl = useRemoteIdentityOnly
      ? remoteProfile?.avatar_url?.trim() || fallbackAvatarUrl?.trim() || undefined
      : localState.profile.avatarUrl?.trim() ||
        remoteProfile?.avatar_url?.trim() ||
        fallbackAvatarUrl?.trim() ||
        undefined;
    const resolvedBio = useRemoteIdentityOnly
      ? remoteProfile?.bio?.trim() || ''
      : localState.profile.bio?.trim() || remoteProfile?.bio?.trim() || '';
    const resolvedGoal = (
      useRemoteIdentityOnly
        ? remoteProfile?.focus_goal || 'balance'
        : localState.profile.focusGoal || remoteProfile?.focus_goal || 'balance'
    ) as FocusGoal;
    const resolvedOnboarding = useRemoteIdentityOnly
      ? remoteProfile !== null
        ? Boolean(remoteProfile.onboarding_completed)
        : localState.profile.onboardingCompleted
      : localState.profile.onboardingCompleted || Boolean(remoteProfile?.onboarding_completed);
    const resolvedCreatedAt =
      !useRemoteIdentityOnly && localState.profile.createdAt && remoteProfile?.profile_created_at
        ? localState.profile.createdAt < remoteProfile.profile_created_at
          ? localState.profile.createdAt
          : remoteProfile.profile_created_at
        : remoteProfile?.profile_created_at ||
          localState.profile.createdAt ||
          new Date().toISOString().slice(0, 10);

    const resolvedThemeMode = (
      useRemoteIdentityOnly
        ? remoteProfile?.theme_mode || localState.settings.themeMode || 'system'
        : localState.settings.themeMode || remoteProfile?.theme_mode || 'system'
    ) as ThemeMode;
    const resolvedLanguage = (
      useRemoteIdentityOnly
        ? remoteProfile?.language || localState.settings.language || 'vi'
        : localState.settings.language || remoteProfile?.language || 'vi'
    ) as Language;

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
        reminder_time:
          remoteProfile?.reminder_time || localState.settings.reminderTime || '08:00',
        notifications_enabled: localState.settings.notificationsEnabled,
        language: resolvedLanguage,
        profile_created_at: resolvedCreatedAt,
        timezone_offset_minutes: tzOffset,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    if (profErr) {
      return { kind: 'synced', mergedState: localState, syncedHabitCount: 0, error: profErr.message };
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
        avatarUrl: fallbackAvatarUrl?.trim() || (useRemoteIdentityOnly ? undefined : localState.guestAccount?.avatarUrl),
      },
    };

    return {
      kind: 'synced',
      mergedState,
      syncedHabitCount: mergedHabits.filter((h) => !h.archived).length,
    };
  } catch (err) {
    return {
      kind: 'synced',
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

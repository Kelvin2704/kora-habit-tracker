import { Platform } from 'react-native';
import {
  AppState,
  CommunityBlueprint,
  FocusGoal,
  GoalType,
  Habit,
  HabitLog,
  Language,
  LogsByDate,
  MicroPod,
  MicroPodDetail,
  PodChallengeDays,
  PodCheer,
  PodCheerEmoji,
  PodDayStatus,
  PodMember,
  PodNote,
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

export function makeUserBlueprintId(userId: string, habitId: string): string {
  return `bp_${userId.slice(0, 8)}_${habitId}`;
}

function habitToBlueprintRow(
  userId: string,
  habit: Habit,
  authorName: string,
  authorAvatarUrl?: string
) {
  return {
    id: makeUserBlueprintId(userId, habit.id),
    author_id: userId,
    source_habit_id: habit.id,
    author_name: authorName.trim() || 'Kora User',
    author_avatar_url: authorAvatarUrl?.trim() || null,
    name: habit.name,
    note: habit.note ?? '',
    icon: habit.icon,
    color: habit.color,
    type: habit.type,
    target: Math.max(1, habit.target || 1),
    unit: habit.unit ?? '',
    time_of_day: habit.timeOfDay,
    habit_time: habit.time || '08:00',
    duration: Math.max(1, habit.duration || 15),
    days: habit.days,
    category: habit.category ?? 'balance',
    distribute_evenly: Boolean(habit.distributeEvenly),
    active_window_start: habit.activeWindowStart ?? null,
    active_window_end: habit.activeWindowEnd ?? null,
    reminder_slots: habit.reminderSlots ?? null,
    is_active: habit.visibility === 'community' && !habit.archived,
    updated_at: new Date().toISOString(),
  };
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

    // Sync any opt-in community habits to public blueprints automatically
    const communityCandidates = mergedHabits.filter(
      (h) => h.visibility === 'community' && !h.archived
    );
    if (communityCandidates.length > 0) {
      await supabase
        .from('kora_habit_blueprints')
        .upsert(
          communityCandidates.map((h) =>
            habitToBlueprintRow(userId, h, resolvedName, resolvedAvatarUrl)
          ),
          { onConflict: 'id' }
        )
        .then(() => {});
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

export async function syncHabitBlueprintToCloud(
  userId: string,
  habit: Habit,
  authorName: string,
  authorAvatarUrl?: string
): Promise<void> {
  if (!supabase) return;
  const shouldPublish = habit.visibility === 'community' && !habit.archived;
  if (shouldPublish) {
    await supabase
      .from('kora_habit_blueprints')
      .upsert(habitToBlueprintRow(userId, habit, authorName, authorAvatarUrl), {
        onConflict: 'id',
      })
      .then(() => {});
  } else {
    await supabase
      .from('kora_habit_blueprints')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('author_id', userId)
      .eq('source_habit_id', habit.id)
      .then(() => {});
  }
}

interface DbBlueprintRow {
  id: string;
  author_id: string | null;
  source_habit_id: string | null;
  author_name: string;
  author_avatar_url: string | null;
  name: string;
  note: string;
  icon: string;
  color: string;
  type: string;
  target: number;
  unit: string;
  time_of_day: string;
  habit_time: string;
  duration: number;
  days: number[];
  category: string;
  distribute_evenly: boolean;
  active_window_start: string | null;
  active_window_end: string | null;
  reminder_slots: string[] | null;
  adoptions_count: number;
  is_active: boolean;
  updated_at: string;
}

function dbToBlueprint(row: DbBlueprintRow): CommunityBlueprint {
  const validGoals: FocusGoal[] = ['health', 'focus', 'mindfulness', 'balance'];
  return {
    id: row.id,
    authorId: row.author_id ?? undefined,
    sourceHabitId: row.source_habit_id ?? undefined,
    authorName: row.author_name || 'Kora Community',
    authorAvatarUrl: row.author_avatar_url ?? undefined,
    name: row.name,
    note: row.note ?? '',
    icon: row.icon || 'sparkles',
    color: row.color || 'teal',
    type: (row.type === 'counter' ? 'counter' : 'checkin') as GoalType,
    target: row.target ?? 1,
    unit: row.unit ?? '',
    timeOfDay: (['Anytime', 'Morning', 'Afternoon', 'Evening'].includes(row.time_of_day)
      ? row.time_of_day
      : 'Anytime') as TimeOfDay,
    time: row.habit_time || '08:00',
    duration: row.duration ?? 15,
    days: Array.isArray(row.days) ? row.days : [0, 1, 2, 3, 4, 5, 6],
    category: (validGoals.includes(row.category as FocusGoal)
      ? row.category
      : 'balance') as FocusGoal,
    distributeEvenly: Boolean(row.distribute_evenly),
    activeWindowStart: row.active_window_start ?? undefined,
    activeWindowEnd: row.active_window_end ?? undefined,
    reminderSlots: Array.isArray(row.reminder_slots) ? row.reminder_slots : undefined,
    adoptionsCount: row.adoptions_count ?? 0,
    isActive: Boolean(row.is_active),
    updatedAt: row.updated_at,
  };
}

export async function fetchCommunityBlueprints(
  limit = 50
): Promise<{ blueprints: CommunityBlueprint[]; error?: string }> {
  if (!supabase) {
    return { blueprints: [], error: 'Supabase not configured' };
  }
  const { data, error } = await supabase
    .from('kora_habit_blueprints')
    .select('*')
    .eq('is_active', true)
    .order('adoptions_count', { ascending: false })
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (error) {
    return { blueprints: [], error: error.message };
  }
  return {
    blueprints: ((data as DbBlueprintRow[] | null) ?? []).map(dbToBlueprint),
  };
}

export async function incrementBlueprintAdoption(blueprintId: string): Promise<void> {
  if (!supabase || !blueprintId) return;
  await supabase
    .rpc('increment_blueprint_adoption', { p_blueprint_id: blueprintId })
    .then(() => {});
}

export async function removeHabitBlueprintFromCloud(
  userId: string,
  habitId: string
): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('kora_habit_blueprints')
    .delete()
    .eq('author_id', userId)
    .eq('source_habit_id', habitId)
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

// ---------- Micro-Pods (3-5 Members) & 1-Tap Cheers ----------

interface DbPodRow {
  id: string;
  blueprint_id: string | null;
  title?: string | null;
  description?: string | null;
  creator_name?: string | null;
  creator_avatar_url?: string | null;
  challenge_days?: number | null;
  start_date_key?: string | null;
  habit_name: string;
  habit_icon: string;
  habit_color: string;
  habit_type?: string | null;
  habit_target?: number | null;
  habit_unit?: string | null;
  habit_time_of_day?: string | null;
  habit_time?: string | null;
  habit_duration?: number | null;
  habit_days?: number[] | null;
  creator_id: string;
  invite_code: string;
  max_members: number;
  is_open: boolean;
  member_count?: number;
  updated_at: string;
}

interface DbPodMemberRow {
  pod_id: string;
  user_id: string;
  habit_id: string | null;
  display_name: string;
  avatar_url: string | null;
  current_streak: number;
  today_date_key: string | null;
  today_status: string;
  completed_at?: string | null;
  recent_days?: Record<string, string> | null;
}

interface DbPodCheerRow {
  id: string;
  pod_id: string;
  sender_id: string;
  sender_name?: string | null;
  target_user_id: string;
  emoji: string;
  date_key: string;
  created_at: string;
}

interface DbPodNoteRow {
  id: string;
  pod_id: string;
  user_id: string;
  author_name?: string | null;
  author_avatar_url?: string | null;
  date_key: string;
  status_snapshot?: string | null;
  content: string;
  created_at: string;
}

interface DbPodNoteCheerRow {
  note_id: string;
  user_id: string;
  created_at: string;
}

function makeInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function dbToPod(row: DbPodRow): MicroPod {
  const validChallenge = [0, 7, 14, 21, 30].includes(Number(row.challenge_days))
    ? (Number(row.challenge_days) as PodChallengeDays)
    : 14;
  return {
    id: row.id,
    blueprintId: row.blueprint_id ?? undefined,
    title: row.title?.trim() || row.habit_name,
    description: row.description?.trim() || '',
    creatorName: row.creator_name?.trim() || 'Kora Friend',
    creatorAvatarUrl: row.creator_avatar_url ?? undefined,
    challengeDays: validChallenge,
    startDateKey: row.start_date_key || new Date().toISOString().slice(0, 10),
    habitName: row.habit_name,
    habitIcon: row.habit_icon || 'sparkles',
    habitColor: row.habit_color || 'teal',
    habitType: (row.habit_type === 'counter' ? 'counter' : 'checkin') as GoalType,
    habitTarget: row.habit_target ?? 1,
    habitUnit: row.habit_unit ?? '',
    habitTimeOfDay: (['Anytime', 'Morning', 'Afternoon', 'Evening'].includes(
      row.habit_time_of_day || ''
    )
      ? row.habit_time_of_day
      : 'Anytime') as TimeOfDay,
    habitTime: row.habit_time || '08:00',
    habitDuration: row.habit_duration ?? 15,
    habitDays:
      Array.isArray(row.habit_days) && row.habit_days.length > 0
        ? row.habit_days
        : [0, 1, 2, 3, 4, 5, 6],
    creatorId: row.creator_id,
    inviteCode: row.invite_code,
    maxMembers: row.max_members ?? 5,
    isOpen: Boolean(row.is_open),
    memberCount: row.member_count ?? 1,
    updatedAt: row.updated_at,
  };
}

function dbToPodMember(row: DbPodMemberRow, todayDateKey: string): PodMember {
  const isToday = row.today_date_key === todayDateKey;
  const rawStatus = row.today_status;
  const resolvedStatus: PodDayStatus =
    isToday && (rawStatus === 'done' || rawStatus === 'rest')
      ? rawStatus
      : 'pending';

  const recentDays: Record<string, PodDayStatus> = {};
  if (row.recent_days && typeof row.recent_days === 'object') {
    Object.entries(row.recent_days).forEach(([k, v]) => {
      recentDays[k] = v === 'done' || v === 'rest' ? v : 'pending';
    });
  }
  recentDays[todayDateKey] = resolvedStatus;

  return {
    podId: row.pod_id,
    userId: row.user_id,
    habitId: row.habit_id ?? undefined,
    displayName: row.display_name || 'Kora Friend',
    avatarUrl: row.avatar_url ?? undefined,
    currentStreak: row.current_streak ?? 0,
    todayDateKey: row.today_date_key ?? undefined,
    todayStatus: resolvedStatus,
    completedAt: isToday ? row.completed_at ?? undefined : undefined,
    recentDays,
  };
}

function dbToPodCheer(row: DbPodCheerRow): PodCheer {
  const emoji: PodCheerEmoji =
    row.emoji === '🔥' ? '🔥' : row.emoji === '👋' ? '👋' : '👏';
  return {
    id: row.id,
    podId: row.pod_id,
    senderId: row.sender_id,
    senderName: row.sender_name?.trim() || 'Teammate',
    targetUserId: row.target_user_id,
    emoji,
    dateKey: row.date_key,
    createdAt: row.created_at,
  };
}

function dbToPodNote(
  row: DbPodNoteRow,
  cheerCount: number,
  cheeredByMe: boolean
): PodNote {
  const rawStatus = row.status_snapshot;
  const statusSnapshot: PodDayStatus =
    rawStatus === 'done' || rawStatus === 'rest' ? rawStatus : 'pending';
  return {
    id: row.id,
    podId: row.pod_id,
    userId: row.user_id,
    authorName: row.author_name?.trim() || 'Teammate',
    authorAvatarUrl: row.author_avatar_url ?? undefined,
    dateKey: row.date_key,
    statusSnapshot,
    content: row.content,
    createdAt: row.created_at,
    cheerCount,
    cheeredByMe,
  };
}

export async function fetchPodsState(
  userId: string,
  todayDateKey: string
): Promise<{ myPods: MicroPodDetail[]; openPods: MicroPod[]; error?: string }> {
  if (!supabase) {
    return { myPods: [], openPods: [], error: 'Supabase not configured' };
  }

  const [myMembershipsRes, allPodsRes] = await Promise.all([
    supabase.from('kora_pod_members').select('pod_id').eq('user_id', userId),
    supabase
      .from('kora_pods')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(40),
  ]);

  if (myMembershipsRes.error) {
    return { myPods: [], openPods: [], error: myMembershipsRes.error.message };
  }
  if (allPodsRes.error) {
    return { myPods: [], openPods: [], error: allPodsRes.error.message };
  }

  const myPodIds = new Set(
    ((myMembershipsRes.data as { pod_id: string }[] | null) ?? []).map(
      (r) => r.pod_id
    )
  );
  const allPods = ((allPodsRes.data as DbPodRow[] | null) ?? []).map(dbToPod);
  const myBasePods = allPods.filter((p) => myPodIds.has(p.id));
  const openPods = allPods.filter(
    (p) => !myPodIds.has(p.id) && p.isOpen && p.memberCount < p.maxMembers
  );

  if (myBasePods.length === 0) {
    return { myPods: [], openPods };
  }

  const myIdArray = myBasePods.map((p) => p.id);
  const [membersRes, cheersRes, notesRes] = await Promise.all([
    supabase
      .from('kora_pod_members')
      .select('*')
      .in('pod_id', myIdArray)
      .order('joined_at', { ascending: true }),
    supabase
      .from('kora_pod_cheers')
      .select('*')
      .in('pod_id', myIdArray)
      .eq('date_key', todayDateKey),
    supabase
      .from('kora_pod_notes')
      .select('*')
      .in('pod_id', myIdArray)
      .order('created_at', { ascending: false })
      .limit(120),
  ]);

  const allMembers = ((membersRes.data as DbPodMemberRow[] | null) ?? []).map(
    (m) => dbToPodMember(m, todayDateKey)
  );
  const allCheers = ((cheersRes.data as DbPodCheerRow[] | null) ?? []).map(
    dbToPodCheer
  );

  const rawNotes = (notesRes.data as DbPodNoteRow[] | null) ?? [];
  const noteCheerCounts = new Map<string, number>();
  const myCheeredNotes = new Set<string>();
  if (rawNotes.length > 0) {
    const noteIds = rawNotes.map((n) => n.id);
    const { data: noteCheersData } = await supabase
      .from('kora_pod_note_cheers')
      .select('note_id, user_id, created_at')
      .in('note_id', noteIds);
    ((noteCheersData as DbPodNoteCheerRow[] | null) ?? []).forEach((nc) => {
      noteCheerCounts.set(nc.note_id, (noteCheerCounts.get(nc.note_id) ?? 0) + 1);
      if (nc.user_id === userId) myCheeredNotes.add(nc.note_id);
    });
  }

  const allNotes: PodNote[] = rawNotes.map((n) =>
    dbToPodNote(n, noteCheerCounts.get(n.id) ?? 0, myCheeredNotes.has(n.id))
  );

  const myPods: MicroPodDetail[] = myBasePods.map((pod) => {
    const members = allMembers.filter((m) => m.podId === pod.id);
    const todayCheers = allCheers.filter((c) => c.podId === pod.id);
    const notes = allNotes.filter((n) => n.podId === pod.id);
    return {
      ...pod,
      memberCount: members.length || pod.memberCount,
      members,
      todayCheers,
      notes,
    };
  });

  return { myPods, openPods };
}

export async function createMicroPodOnCloud(params: {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  title: string;
  description: string;
  challengeDays: PodChallengeDays;
  isOpen: boolean;
  habit: Habit;
  currentStreak: number;
  todayStatus: PodDayStatus;
  todayDateKey: string;
  completedAt?: string;
  recentDays: Record<string, PodDayStatus>;
}): Promise<{ podId?: string; inviteCode?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };

  const inviteCode = makeInviteCode();
  const buildPodPayload = (blueprintId: string | null) => ({
    blueprint_id: blueprintId,
    title: params.title.trim() || params.habit.name,
    description: params.description.trim(),
    creator_name: params.displayName.trim() || 'Kora User',
    creator_avatar_url: params.avatarUrl?.trim() || null,
    challenge_days: params.challengeDays,
    start_date_key: params.todayDateKey,
    habit_name: params.habit.name,
    habit_icon: params.habit.icon,
    habit_color: params.habit.color,
    habit_type: params.habit.type,
    habit_target: Math.max(1, params.habit.target || 1),
    habit_unit: params.habit.unit ?? '',
    habit_time_of_day: params.habit.timeOfDay,
    habit_time: params.habit.time || '08:00',
    habit_duration: Math.max(1, params.habit.duration || 15),
    habit_days: params.habit.days,
    creator_id: params.userId,
    invite_code: inviteCode,
    max_members: 5,
    is_open: params.isOpen,
  });

  let { data: podRow, error: podErr } = await supabase
    .from('kora_pods')
    .insert(buildPodPayload(params.habit.sourceBlueprintId ?? null))
    .select('id, invite_code')
    .single();

  if (podErr && (podErr.code === '23503' || podErr.message?.includes('blueprint_id')) && params.habit.sourceBlueprintId) {
    const retry = await supabase
      .from('kora_pods')
      .insert(buildPodPayload(null))
      .select('id, invite_code')
      .single();
    podRow = retry.data;
    podErr = retry.error;
  }

  if (podErr || !podRow) {
    return { error: podErr?.message || 'Could not create pod' };
  }

  const { error: memErr } = await supabase.from('kora_pod_members').insert({
    pod_id: podRow.id,
    user_id: params.userId,
    habit_id: params.habit.id,
    display_name: params.displayName.trim() || 'Kora User',
    avatar_url: params.avatarUrl?.trim() || null,
    current_streak: Math.max(0, params.currentStreak),
    today_date_key: params.todayDateKey,
    today_status: params.todayStatus,
    completed_at: params.completedAt ?? null,
    recent_days: params.recentDays,
  });

  if (memErr) {
    await supabase.from('kora_pods').delete().eq('id', podRow.id).then(() => {});
    return { error: memErr.message };
  }

  return { podId: podRow.id, inviteCode: podRow.invite_code };
}

export async function lookupPodForJoinOnCloud(
  podIdOrCode: string
): Promise<{ pod?: MicroPod; errorCode?: 'POD_NOT_FOUND'; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const raw = podIdOrCode.trim();
  if (!raw) return { errorCode: 'POD_NOT_FOUND' };

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      raw
    );
  if (isUuid) {
    const { data, error } = await supabase
      .from('kora_pods')
      .select('*')
      .eq('id', raw)
      .maybeSingle();
    if (error || !data) return { errorCode: 'POD_NOT_FOUND', error: error?.message };
    return { pod: dbToPod(data as DbPodRow) };
  }

  const { data, error } = await supabase.rpc('find_pod_for_invite', {
    p_code: raw.toUpperCase(),
  });
  const row = Array.isArray(data) ? (data[0] as DbPodRow | undefined) : undefined;
  if (error || !row) return { errorCode: 'POD_NOT_FOUND', error: error?.message };
  return { pod: dbToPod(row) };
}

export async function joinMicroPodOnCloud(params: {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  podId: string;
  matchedHabitId?: string;
  currentStreak: number;
  todayStatus: PodDayStatus;
  todayDateKey: string;
  completedAt?: string;
  recentDays: Record<string, PodDayStatus>;
}): Promise<{ errorCode?: 'POD_FULL' | 'POD_NOT_FOUND'; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };

  const { error: joinErr } = await supabase.from('kora_pod_members').insert({
    pod_id: params.podId,
    user_id: params.userId,
    habit_id: params.matchedHabitId ?? null,
    display_name: params.displayName.trim() || 'Kora User',
    avatar_url: params.avatarUrl?.trim() || null,
    current_streak: Math.max(0, params.currentStreak),
    today_date_key: params.todayDateKey,
    today_status: params.todayStatus,
    completed_at: params.completedAt ?? null,
    recent_days: params.recentDays,
  });

  if (joinErr) {
    if (joinErr.message.includes('POD_FULL')) {
      return { errorCode: 'POD_FULL', error: joinErr.message };
    }
    return { error: joinErr.message };
  }

  return {};
}

export async function leaveMicroPodOnCloud(
  userId: string,
  podId: string
): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { error } = await supabase
    .from('kora_pod_members')
    .delete()
    .eq('pod_id', podId)
    .eq('user_id', userId);
  if (error) return { error: error.message };
  return {};
}

export async function deletePodOnCloud(
  userId: string,
  podId: string
): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { error } = await supabase
    .from('kora_pods')
    .delete()
    .eq('id', podId)
    .eq('creator_id', userId);
  if (error) return { error: error.message };
  return {};
}

export async function postPodNoteOnCloud(params: {
  podId: string;
  userId: string;
  authorName: string;
  authorAvatarUrl?: string;
  dateKey: string;
  statusSnapshot: PodDayStatus;
  content: string;
}): Promise<{ note?: PodNote; rateLimited?: boolean; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const cleanContent = params.content.trim().slice(0, 200);
  if (!cleanContent) return { error: 'Empty content' };

  const { data, error } = await supabase
    .from('kora_pod_notes')
    .insert({
      pod_id: params.podId,
      user_id: params.userId,
      author_name: params.authorName.trim() || 'Teammate',
      author_avatar_url: params.authorAvatarUrl?.trim() || null,
      date_key: params.dateKey,
      status_snapshot: params.statusSnapshot,
      content: cleanContent,
    })
    .select('*')
    .single();

  if (error) {
    if (error.message?.includes('POD_NOTE_DAILY_LIMIT')) {
      return { rateLimited: true };
    }
    return { error: error.message };
  }
  if (!data) return { error: 'Could not post note' };
  return { note: dbToPodNote(data as DbPodNoteRow, 0, false) };
}

export async function togglePodNoteCheerOnCloud(
  noteId: string,
  userId: string,
  currentlyCheered: boolean
): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  if (currentlyCheered) {
    const { error } = await supabase
      .from('kora_pod_note_cheers')
      .delete()
      .eq('note_id', noteId)
      .eq('user_id', userId);
    if (error) return { error: error.message };
    return {};
  }
  const { error } = await supabase.from('kora_pod_note_cheers').insert({
    note_id: noteId,
    user_id: userId,
  });
  if (error && error.code !== '23505') return { error: error.message };
  return {};
}

export async function sendPodCheerOnCloud(params: {
  podId: string;
  senderId: string;
  senderName: string;
  targetUserId: string;
  emoji: PodCheerEmoji;
  dateKey: string;
}): Promise<{ alreadyCheered?: boolean; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { error } = await supabase.from('kora_pod_cheers').insert({
    pod_id: params.podId,
    sender_id: params.senderId,
    sender_name: params.senderName.trim() || 'Teammate',
    target_user_id: params.targetUserId,
    emoji: params.emoji,
    date_key: params.dateKey,
  });
  if (error) {
    if (error.code === '23505') return { alreadyCheered: true };
    return { error: error.message };
  }
  return {};
}

export async function syncPodMembersProgressOnCloud(
  userId: string,
  displayName: string,
  avatarUrl: string | undefined,
  memberships: {
    podId: string;
    currentStreak: number;
    todayStatus: PodDayStatus;
    todayDateKey: string;
    completedAt?: string;
    recentDays: Record<string, PodDayStatus>;
  }[]
): Promise<void> {
  if (!supabase || memberships.length === 0) return;
  await Promise.all(
    memberships.map((m) =>
      supabase!
        .from('kora_pod_members')
        .update({
          display_name: displayName.trim() || 'Kora User',
          avatar_url: avatarUrl?.trim() || null,
          current_streak: Math.max(0, m.currentStreak),
          today_date_key: m.todayDateKey,
          today_status: m.todayStatus,
          completed_at: m.completedAt ?? null,
          recent_days: m.recentDays,
          updated_at: new Date().toISOString(),
        })
        .eq('pod_id', m.podId)
        .eq('user_id', userId)
        .then(() => {})
    )
  );
}

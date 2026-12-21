import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from '../types/habit';
import { APP_STATE_VERSION, createInitialAppState } from '../data/templates';
import { getTodayKey } from '../utils/dates';

const STORAGE_KEY = 'kora_app_data_v2';

function normalizeState(raw: Partial<AppState> | null | undefined): AppState {
  const base = createInitialAppState();
  if (!raw || typeof raw !== 'object') return base;

  const profileCreatedAt =
    typeof raw.profile?.createdAt === 'string'
      ? raw.profile.createdAt
      : getTodayKey();

  const habits = Array.isArray(raw.habits)
    ? raw.habits
        .filter(
          (h) =>
            h &&
            typeof h.id === 'string' &&
            typeof h.name === 'string' &&
            Array.isArray(h.days)
        )
        .map((h) => ({
          ...h,
          createdAt:
            typeof h.createdAt === 'string' ? h.createdAt : profileCreatedAt,
        }))
    : [];

  const logs =
    raw.logs && typeof raw.logs === 'object' && !Array.isArray(raw.logs)
      ? raw.logs
      : {};

  const notifications = Array.isArray(raw.notifications)
    ? raw.notifications.filter(
        (n) => n && typeof n.id === 'string' && typeof n.title === 'string'
      )
    : [];

  const firedReminderKeys: Record<string, string[]> = {};
  if (raw.firedReminderKeys && typeof raw.firedReminderKeys === 'object') {
    Object.entries(raw.firedReminderKeys)
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 3)
      .forEach(([dateKey, keys]) => {
        if (Array.isArray(keys)) {
          firedReminderKeys[dateKey] = keys.filter((k) => typeof k === 'string');
        }
      });
  }

  const validTriggers = new Set([
    'milestone_3_habits',
    'milestone_3_days',
    'limit_5_habits',
    'community',
  ]);
  const seenTriggers = Array.isArray(raw.guestAccount?.seenTriggers)
    ? raw.guestAccount.seenTriggers.filter(
        (t): t is NonNullable<AppState['guestAccount']>['seenTriggers'] extends Array<infer U> | undefined ? U : never =>
          typeof t === 'string' && validTriggers.has(t)
      )
    : [];

  const unlockedMilestones: Record<string, string> | undefined =
    raw.unlockedMilestones &&
    typeof raw.unlockedMilestones === 'object' &&
    !Array.isArray(raw.unlockedMilestones)
      ? Object.fromEntries(
          Object.entries(raw.unlockedMilestones).filter(
            ([k, v]) => typeof k === 'string' && typeof v === 'string'
          )
        )
      : undefined;

  const streakShields =
    raw.streakShields && typeof raw.streakShields === 'object'
      ? {
          count:
            typeof raw.streakShields.count === 'number'
              ? Math.max(0, raw.streakShields.count)
              : 1,
          maxCount:
            typeof raw.streakShields.maxCount === 'number'
              ? Math.max(1, raw.streakShields.maxCount)
              : 2,
          protectedDates: Array.isArray(raw.streakShields.protectedDates)
            ? raw.streakShields.protectedDates.filter(
                (d): d is string => typeof d === 'string'
              )
            : [],
          awardedMilestones: Array.isArray(raw.streakShields.awardedMilestones)
            ? raw.streakShields.awardedMilestones.filter(
                (n): n is number => typeof n === 'number'
              )
            : [],
        }
      : undefined;

  const dailyReflections =
    raw.dailyReflections &&
    typeof raw.dailyReflections === 'object' &&
    !Array.isArray(raw.dailyReflections)
      ? raw.dailyReflections
      : undefined;

  return {
    version: APP_STATE_VERSION,
    profile: {
      name: typeof raw.profile?.name === 'string' ? raw.profile.name : '',
      focusGoal: raw.profile?.focusGoal ?? 'balance',
      avatarUrl:
        typeof raw.profile?.avatarUrl === 'string'
          ? raw.profile.avatarUrl
          : undefined,
      bio: typeof raw.profile?.bio === 'string' ? raw.profile.bio : '',
      onboardingCompleted: Boolean(raw.profile?.onboardingCompleted),
      createdAt: profileCreatedAt,
    },
    habits,
    logs,
    notifications,
    firedReminderKeys,
    unlockedMilestones,
    streakShields,
    dailyReflections,
    guestAccount: {
      isSignedIn: Boolean(raw.guestAccount?.isSignedIn),
      userId:
        typeof raw.guestAccount?.userId === 'string'
          ? raw.guestAccount.userId
          : undefined,
      userEmail:
        typeof raw.guestAccount?.userEmail === 'string'
          ? raw.guestAccount.userEmail
          : undefined,
      avatarUrl:
        typeof raw.guestAccount?.avatarUrl === 'string'
          ? raw.guestAccount.avatarUrl
          : undefined,
      promptDismissedUntil:
        typeof raw.guestAccount?.promptDismissedUntil === 'string'
          ? raw.guestAccount.promptDismissedUntil
          : undefined,
      seenTriggers,
    },
    settings: {
      themeMode:
        raw.settings?.themeMode === 'light' ||
        raw.settings?.themeMode === 'dark' ||
        raw.settings?.themeMode === 'system'
          ? raw.settings.themeMode
          : typeof raw.settings?.darkMode === 'boolean'
          ? raw.settings.darkMode
            ? 'dark'
            : 'light'
          : 'system',
      colorTheme:
        raw.settings?.colorTheme === 'emerald' ||
        raw.settings?.colorTheme === 'lavender' ||
        raw.settings?.colorTheme === 'apricot'
          ? raw.settings.colorTheme
          : 'apricot',
      darkMode: raw.settings?.darkMode ?? false,
      liquidGlass: raw.settings?.liquidGlass ?? false,
      hapticsEnabled: raw.settings?.hapticsEnabled ?? true,
      reminderTime:
        typeof raw.settings?.reminderTime === 'string'
          ? raw.settings.reminderTime
          : '08:00',
      notificationsEnabled: raw.settings?.notificationsEnabled ?? true,
      notificationSoundEnabled: raw.settings?.notificationSoundEnabled ?? true,
      notificationSoundId:
        raw.settings?.notificationSoundId === 'kalimba' ||
        raw.settings?.notificationSoundId === 'dewdrop' ||
        raw.settings?.notificationSoundId === 'windchime' ||
        raw.settings?.notificationSoundId === 'marimba'
          ? raw.settings.notificationSoundId
          : 'windchime',
      language: raw.settings?.language === 'en' ? 'en' : 'vi',
    },
  };
}

export const koraRepository = {
  async load(): Promise<AppState | null> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<AppState>;
      return normalizeState(parsed);
    } catch {
      return null;
    }
  },

  async save(state: AppState): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors cleanly
    }
  },

  async clear(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  },

  exportJson(state: AppState): string {
    return JSON.stringify(
      {
        app: 'kora',
        exportedAt: new Date().toISOString(),
        data: state,
      },
      null,
      2
    );
  },

  parseBackupJson(input: string): AppState | null {
    try {
      const parsed = JSON.parse(input.trim());
      const candidate =
        parsed && typeof parsed === 'object' && parsed.data && typeof parsed.data === 'object'
          ? (parsed.data as Partial<AppState>)
          : (parsed as Partial<AppState>);

      if (!candidate || !Array.isArray(candidate.habits)) {
        return null;
      }
      const normalized = normalizeState(candidate);
      normalized.profile.onboardingCompleted = true;
      return normalized;
    } catch {
      return null;
    }
  },
};

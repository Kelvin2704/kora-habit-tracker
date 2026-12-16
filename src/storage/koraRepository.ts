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

  return {
    version: APP_STATE_VERSION,
    profile: {
      name: typeof raw.profile?.name === 'string' ? raw.profile.name : '',
      focusGoal: raw.profile?.focusGoal ?? 'balance',
      onboardingCompleted: Boolean(raw.profile?.onboardingCompleted),
      createdAt: profileCreatedAt,
    },
    habits,
    logs,
    notifications,
    settings: {
      darkMode: raw.settings?.darkMode ?? false,
      liquidGlass: raw.settings?.liquidGlass ?? false,
      hapticsEnabled: raw.settings?.hapticsEnabled ?? true,
      reminderTime:
        typeof raw.settings?.reminderTime === 'string'
          ? raw.settings.reminderTime
          : '08:00',
      notificationsEnabled: raw.settings?.notificationsEnabled ?? true,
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

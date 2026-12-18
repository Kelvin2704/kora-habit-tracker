export type TimeOfDay = 'Anytime' | 'Morning' | 'Afternoon' | 'Evening';

export type GoalType = 'checkin' | 'counter';

export type PresetPastelId = 'teal' | 'sky' | 'amber' | 'emerald' | 'lavender' | 'rose';
export type PastelId = PresetPastelId | (string & {});

export type HabitIconPreset =
  | 'droplets'
  | 'sparkles'
  | 'zap'
  | 'footprints'
  | 'book-open'
  | 'sun'
  | 'moon'
  | 'heart'
  | 'dumbbell'
  | 'leaf'
  | 'coffee'
  | 'music';

export type HabitIconName = HabitIconPreset | (string & {});

export type Language = 'vi' | 'en';

export type TabKey = 'today' | 'habits' | 'insights' | 'account';

export type ThemeMode = 'system' | 'light' | 'dark';

export type FocusGoal = 'health' | 'focus' | 'mindfulness' | 'balance';

export type HabitVisibility = 'private' | 'community';

export type HabitSyncStatus = 'local' | 'pending' | 'synced';

export type AccountPromptTrigger =
  | 'milestone_3_habits'
  | 'milestone_3_days'
  | 'limit_5_habits'
  | 'community';

export const GUEST_HABIT_LIMIT = 5;

export interface GuestAccountState {
  isSignedIn?: boolean;
  userId?: string;
  userEmail?: string;
  avatarUrl?: string;
  promptDismissedUntil?: string; // YYYY-MM-DD
  seenTriggers?: AccountPromptTrigger[];
}

export interface UserProfile {
  name: string;
  focusGoal: FocusGoal;
  avatarUrl?: string;
  bio?: string;
  onboardingCompleted: boolean;
  createdAt: string; // YYYY-MM-DD
}

export interface Habit {
  id: string;
  name: string;
  icon: HabitIconName;
  color: PastelId;
  type: GoalType;
  target: number;
  unit: string;
  timeOfDay: TimeOfDay;
  time: string;
  duration: number;
  note: string;
  days: number[]; // 0 = Sun ... 6 = Sat
  createdAt?: string; // YYYY-MM-DD
  archived?: boolean;
  category?: FocusGoal;
  templateId?: string;
  distributeEvenly?: boolean;
  activeWindowStart?: string; // HH:MM
  activeWindowEnd?: string; // HH:MM
  reminderSlots?: string[]; // e.g. ['08:00', '10:30', ...]
  reminderEnabled?: boolean;
  visibility?: HabitVisibility;
  sourceBlueprintId?: string;
  syncStatus?: HabitSyncStatus;
}

export interface HabitTemplate {
  templateId: string;
  nameVi: string;
  nameEn: string;
  noteVi: string;
  noteEn: string;
  unitVi: string;
  unitEn: string;
  category: FocusGoal;
  icon: HabitIconName;
  color: PastelId;
  type: GoalType;
  target: number;
  timeOfDay: TimeOfDay;
  time: string;
  duration: number;
  days: number[];
  distributeEvenly?: boolean;
  activeWindowStart?: string;
  activeWindowEnd?: string;
  reminderSlots?: string[];
  reminderEnabled?: boolean;
}

export interface HabitLog {
  value: number;
  skipped: boolean;
  updatedAt?: string;
  slotValues?: Record<string, number>;
  slotGoal?: number;
}

export type LogsByDate = Record<string, Record<string, HabitLog>>;

export type NotificationKind = 'welcome' | 'streak' | 'reminder' | 'milestone';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: string; // ISO timestamp
  read: boolean;
}

export interface AppSettings {
  themeMode?: ThemeMode;
  darkMode: boolean;
  liquidGlass: boolean;
  hapticsEnabled: boolean;
  reminderTime: string;
  notificationsEnabled: boolean;
  language: Language;
}

export interface AppState {
  version: number;
  profile: UserProfile;
  habits: Habit[];
  logs: LogsByDate;
  notifications: AppNotification[];
  settings: AppSettings;
  firedReminderKeys?: Record<string, string[]>;
  guestAccount?: GuestAccountState;
}

export interface DayStats {
  total: number;
  activeTotal: number;
  completed: number;
  skipped: number;
  pct: number;
}

export interface CelebrationEvent {
  kind: 'habit' | 'streak';
  habit?: Habit;
  habitStreak?: number;
  streakCount?: number;
  isFullDay?: boolean;
  habitName?: string;
}

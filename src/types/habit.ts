export type TimeOfDay = 'Anytime' | 'Morning' | 'Afternoon' | 'Evening';

export type GoalType = 'checkin' | 'counter';

export type PastelId = 'teal' | 'sky' | 'amber' | 'emerald' | 'lavender' | 'rose';

export type HabitIconName =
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

export type Language = 'vi' | 'en';

export type TabKey = 'today' | 'habits' | 'insights' | 'settings';

export type FocusGoal = 'health' | 'focus' | 'mindfulness' | 'balance';

export interface UserProfile {
  name: string;
  focusGoal: FocusGoal;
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

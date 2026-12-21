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

export type TabKey = 'today' | 'habits' | 'discover' | 'account';

export type ThemeMode = 'system' | 'light' | 'dark';

export type ColorThemeId = 'apricot' | 'emerald' | 'lavender';

export type FocusGoal = 'health' | 'focus' | 'mindfulness' | 'balance';

export type HabitVisibility = 'private' | 'community';

export type HabitSyncStatus = 'local' | 'pending' | 'synced';

export type MoodLevel = 'energized' | 'calm' | 'tired';

export interface StreakShieldState {
  count: number;
  maxCount: number;
  protectedDates: string[];
  awardedMilestones: number[];
}

export interface DailyReflection {
  mood: MoodLevel;
  note: string;
  updatedAt: string;
}

export type AccountPromptTrigger =
  | 'milestone_3_habits'
  | 'milestone_3_days'
  | 'limit_5_habits'
  | 'community';

export const GUEST_HABIT_LIMIT = 3;
export const ACTIVE_HABIT_LIMIT = 3;

export type HabitAutonomyStage = 'building' | 'autonomy' | 'mastered';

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
  liteLabel?: string;
  stackAfterHabitId?: string;
  benefit?: string;
  autonomyStage?: HabitAutonomyStage;
  autonomyStartDate?: string; // YYYY-MM-DD when self-challenge without reminders started
  autonomyTargetDays?: number; // e.g. 7 days without app reminders
  masteredAt?: string; // YYYY-MM-DD when graduated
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
  benefitVi: string;
  benefitEn: string;
  liteLabelVi?: string;
  liteLabelEn?: string;
}

export interface HabitLog {
  value: number;
  skipped: boolean;
  updatedAt?: string;
  slotValues?: Record<string, number>;
  slotGoal?: number;
  liteCompleted?: boolean;
  mood?: MoodLevel;
  reflectionNote?: string;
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
  habitId?: string;
  habitIcon?: HabitIconName;
  habitColor?: PastelId;
}

export type NotificationSoundId = 'kalimba' | 'dewdrop' | 'windchime' | 'marimba';

export interface AppSettings {
  themeMode?: ThemeMode;
  colorTheme?: ColorThemeId;
  darkMode: boolean;
  liquidGlass: boolean;
  hapticsEnabled: boolean;
  reminderTime: string;
  notificationsEnabled: boolean;
  notificationSoundEnabled?: boolean;
  notificationSoundId?: NotificationSoundId;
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
  unlockedMilestones?: Record<string, string>;
  streakShields?: StreakShieldState;
  dailyReflections?: Record<string, DailyReflection>;
}

export interface DayStats {
  total: number;
  activeTotal: number;
  completed: number;
  skipped: number;
  pct: number;
}

export interface CelebrationEvent {
  kind: 'habit' | 'streak' | 'badge';
  habit?: Habit;
  slotTime?: string;
  habitStreak?: number;
  streakCount?: number;
  isFullDay?: boolean;
  habitName?: string;
  badgeId?: string;
}

export interface CommunityBlueprint {
  id: string;
  authorId?: string;
  sourceHabitId?: string;
  authorName: string;
  authorAvatarUrl?: string;
  name: string;
  note: string;
  icon: HabitIconName;
  color: PastelId;
  type: GoalType;
  target: number;
  unit: string;
  timeOfDay: TimeOfDay;
  time: string;
  duration: number;
  days: number[];
  category: FocusGoal;
  distributeEvenly?: boolean;
  activeWindowStart?: string;
  activeWindowEnd?: string;
  reminderSlots?: string[];
  adoptionsCount: number;
  isActive: boolean;
  updatedAt?: string;
}

export type PodChallengeDays = 0 | 7 | 14 | 21 | 30;
export type PodCheerEmoji = '👏' | '🔥' | '👋';
export type PodDayStatus = 'pending' | 'done' | 'rest';

export interface MicroPod {
  id: string;
  blueprintId?: string;
  title: string;
  description: string;
  creatorName: string;
  creatorAvatarUrl?: string;
  challengeDays: PodChallengeDays;
  startDateKey: string;
  habitName: string;
  habitIcon: HabitIconName;
  habitColor: PastelId;
  habitType: GoalType;
  habitTarget: number;
  habitUnit: string;
  habitTimeOfDay: TimeOfDay;
  habitTime: string;
  habitDuration: number;
  habitDays: number[];
  creatorId: string;
  inviteCode: string;
  maxMembers: number;
  isOpen: boolean;
  memberCount: number;
  updatedAt?: string;
}

export interface PodNote {
  id: string;
  podId: string;
  userId: string;
  authorName: string;
  authorAvatarUrl?: string;
  dateKey: string;
  statusSnapshot: PodDayStatus;
  content: string;
  createdAt: string;
  cheerCount: number;
  cheeredByMe: boolean;
}

export interface MicroPodDetail extends MicroPod {
  members: PodMember[];
  todayCheers: PodCheer[];
  notes: PodNote[];
}

export interface PodMember {
  podId: string;
  userId: string;
  habitId?: string;
  displayName: string;
  avatarUrl?: string;
  currentStreak: number;
  todayDateKey?: string;
  todayStatus: PodDayStatus;
  completedAt?: string;
  recentDays: Record<string, PodDayStatus>;
}

export interface PodCheer {
  id: string;
  podId: string;
  senderId: string;
  senderName: string;
  targetUserId: string;
  emoji: PodCheerEmoji;
  dateKey: string;
  createdAt: string;
}

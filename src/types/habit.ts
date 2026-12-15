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

export type TabKey = 'today' | 'insights' | 'settings';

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
}

export interface HabitLog {
  value: number;
  skipped: boolean;
}

export type LogsByDate = Record<string, Record<string, HabitLog>>;

export interface AppSettings {
  darkMode: boolean;
  hapticsEnabled: boolean;
  reminderTime: string;
  language: Language;
}

export interface AppState {
  habits: Habit[];
  logs: LogsByDate;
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

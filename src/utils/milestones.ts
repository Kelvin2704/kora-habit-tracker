import { DayStats, Habit, LogsByDate } from '../types/habit';
import { getDict } from '../i18n/translations';
import { isHabitLogComplete } from './schedule';
import { MilestoneTone } from '../components/CelebrationGraphics';

export type MilestoneDict = ReturnType<typeof getDict>;
export type MilestoneCategory = 'start' | 'streak' | 'volume';

export interface KoraMilestone {
  id: string;
  category: MilestoneCategory;
  title: string;
  description: string;
  valueLabel: string;
  unitLabel: string;
  tone: MilestoneTone;
  current: number;
  target: number;
  unlocked: boolean;
  earnedAt?: string;
}

export function computeKoraMilestones(params: {
  habits: Habit[];
  logs: LogsByDate;
  overallStreak: number;
  podCount: number;
  getDayStats: (dateKey: string) => DayStats;
  getHabitBestStreak: (habit: Habit) => number;
  dict: MilestoneDict;
  unlockedMilestones?: Record<string, string>;
}): KoraMilestone[] {
  const {
    habits,
    logs,
    overallStreak,
    podCount,
    getDayStats,
    getHabitBestStreak,
    dict,
    unlockedMilestones,
  } = params;

  const habitMap = new Map<string, Habit>(habits.map((h) => [h.id, h]));
  const activeCount = habits.filter((h) => !h.archived).length;

  let totalCompletedReps = 0;
  let fullDaysCount = 0;

  for (const [dateKey, dayLogs] of Object.entries(logs)) {
    if (!dayLogs) continue;
    for (const [habitId, entry] of Object.entries(dayLogs)) {
      if (!entry || entry.skipped) continue;
      const habit = habitMap.get(habitId);
      if (habit) {
        if (isHabitLogComplete(habit, entry)) {
          totalCompletedReps += 1;
        }
      } else if (entry.value >= 1) {
        totalCompletedReps += 1;
      }
    }
    const dayStats = getDayStats(dateKey);
    if (dayStats.total > 0 && dayStats.pct >= 100) {
      fullDaysCount += 1;
    }
  }

  const bestHabitStreak = habits.reduce(
    (best, h) => Math.max(best, getHabitBestStreak(h)),
    0
  );
  const peakStreak = Math.max(overallStreak, bestHabitStreak);

  const list: KoraMilestone[] = [
    // Category 1: Starting & Rhythm
    {
      id: 'first_step',
      category: 'start',
      title: dict.milestoneFirstTitle,
      description: dict.milestoneFirstDesc,
      valueLabel: '1',
      unitLabel: dict.milestoneUnitReps,
      tone: 'emerald',
      current: Math.min(totalCompletedReps, 1),
      target: 1,
      unlocked: totalCompletedReps >= 1,
    },
    {
      id: 'architect_3',
      category: 'start',
      title: dict.milestoneArchitectTitle,
      description: dict.milestoneArchitectDesc,
      valueLabel: '3+',
      unitLabel: dict.milestoneUnitHabits,
      tone: 'emerald',
      current: Math.min(activeCount, 3),
      target: 3,
      unlocked: activeCount >= 3,
    },
    {
      id: 'full_day',
      category: 'start',
      title: dict.milestoneFullDayTitle,
      description: dict.milestoneFullDayDesc,
      valueLabel: '100%',
      unitLabel: dict.milestoneUnitDay,
      tone: 'gold',
      current: Math.min(fullDaysCount, 1),
      target: 1,
      unlocked: fullDaysCount >= 1,
    },
    {
      id: 'full_days_5',
      category: 'start',
      title: dict.milestoneFullDays5Title,
      description: dict.milestoneFullDays5Desc,
      valueLabel: '5',
      unitLabel: dict.milestoneUnitDays,
      tone: 'coral',
      current: Math.min(fullDaysCount, 5),
      target: 5,
      unlocked: fullDaysCount >= 5,
    },

    // Category 2: Discipline Streaks
    {
      id: 'streak_3',
      category: 'streak',
      title: dict.milestoneStreak3Title,
      description: dict.milestoneStreak3Desc,
      valueLabel: '3',
      unitLabel: dict.milestoneUnitDays,
      tone: 'coral',
      current: Math.min(peakStreak, 3),
      target: 3,
      unlocked: peakStreak >= 3,
    },
    {
      id: 'streak_7',
      category: 'streak',
      title: dict.milestoneStreak7Title,
      description: dict.milestoneStreak7Desc,
      valueLabel: '7',
      unitLabel: dict.milestoneUnitDays,
      tone: 'gold',
      current: Math.min(peakStreak, 7),
      target: 7,
      unlocked: peakStreak >= 7,
    },
    {
      id: 'streak_14',
      category: 'streak',
      title: dict.milestoneStreak14Title,
      description: dict.milestoneStreak14Desc,
      valueLabel: '14',
      unitLabel: dict.milestoneUnitDays,
      tone: 'violet',
      current: Math.min(peakStreak, 14),
      target: 14,
      unlocked: peakStreak >= 14,
    },
    {
      id: 'streak_21',
      category: 'streak',
      title: dict.milestoneStreak21Title,
      description: dict.milestoneStreak21Desc,
      valueLabel: '21',
      unitLabel: dict.milestoneUnitDays,
      tone: 'gold',
      current: Math.min(peakStreak, 21),
      target: 21,
      unlocked: peakStreak >= 21,
    },
    {
      id: 'streak_30',
      category: 'streak',
      title: dict.milestoneStreak30Title,
      description: dict.milestoneStreak30Desc,
      valueLabel: '30',
      unitLabel: dict.milestoneUnitDays,
      tone: 'coral',
      current: Math.min(peakStreak, 30),
      target: 30,
      unlocked: peakStreak >= 30,
    },

    // Category 3: Volume & Community
    {
      id: 'checkins_30',
      category: 'volume',
      title: dict.milestoneCheckins30Title,
      description: dict.milestoneCheckins30Desc,
      valueLabel: '30',
      unitLabel: dict.milestoneUnitReps,
      tone: 'emerald',
      current: Math.min(totalCompletedReps, 30),
      target: 30,
      unlocked: totalCompletedReps >= 30,
    },
    {
      id: 'checkins_100',
      category: 'volume',
      title: dict.milestoneCheckins100Title,
      description: dict.milestoneCheckins100Desc,
      valueLabel: '100',
      unitLabel: dict.milestoneUnitReps,
      tone: 'coral',
      current: Math.min(totalCompletedReps, 100),
      target: 100,
      unlocked: totalCompletedReps >= 100,
    },
    {
      id: 'pod_member',
      category: 'volume',
      title: dict.milestonePodTitle,
      description: dict.milestonePodDesc,
      valueLabel: '1+',
      unitLabel: dict.milestoneUnitPod,
      tone: 'violet',
      current: Math.min(podCount, 1),
      target: 1,
      unlocked: podCount >= 1,
    },
  ];

  return list.map((m) => ({
    ...m,
    earnedAt: m.unlocked ? unlockedMilestones?.[m.id] : undefined,
  }));
}

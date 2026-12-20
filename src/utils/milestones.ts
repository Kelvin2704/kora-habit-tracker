import { DayStats, Habit, LogsByDate } from '../types/habit';
import { getDict } from '../i18n/translations';
import { isHabitLogComplete } from './schedule';
import { MilestoneTone } from '../components/CelebrationGraphics';

export type MilestoneDict = ReturnType<typeof getDict>;

export interface KoraMilestone {
  id: string;
  title: string;
  description: string;
  valueLabel: string;
  unitLabel: string;
  tone: MilestoneTone;
  current: number;
  target: number;
  unlocked: boolean;
}

export function computeKoraMilestones(params: {
  habits: Habit[];
  logs: LogsByDate;
  overallStreak: number;
  podCount: number;
  getDayStats: (dateKey: string) => DayStats;
  getHabitBestStreak: (habit: Habit) => number;
  dict: MilestoneDict;
}): KoraMilestone[] {
  const {
    habits,
    logs,
    overallStreak,
    podCount,
    getDayStats,
    getHabitBestStreak,
    dict,
  } = params;

  const habitMap = new Map<string, Habit>(habits.map((h) => [h.id, h]));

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

  return [
    {
      id: 'first_step',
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
      id: 'streak_3',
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
      id: 'full_day',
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
      id: 'streak_7',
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
      id: 'pod_member',
      title: dict.milestonePodTitle,
      description: dict.milestonePodDesc,
      valueLabel: '1+',
      unitLabel: dict.milestoneUnitPod,
      tone: 'violet',
      current: Math.min(podCount, 1),
      target: 1,
      unlocked: podCount >= 1,
    },
    {
      id: 'streak_21',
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
      id: 'checkins_100',
      title: dict.milestoneCheckins100Title,
      description: dict.milestoneCheckins100Desc,
      valueLabel: '100',
      unitLabel: dict.milestoneUnitReps,
      tone: 'coral',
      current: Math.min(totalCompletedReps, 100),
      target: 100,
      unlocked: totalCompletedReps >= 100,
    },
  ];
}

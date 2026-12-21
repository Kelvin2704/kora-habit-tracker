import { DayStats, Habit, LogsByDate } from '../types/habit';
import { getDict } from '../i18n/translations';
import { parseDateKey } from './dates';
import { isHabitLogComplete } from './schedule';
import { MilestoneTone } from '../components/CelebrationGraphics';

export type MilestoneDict = ReturnType<typeof getDict>;
export type MilestoneCategory = 'start' | 'streak' | 'resilience' | 'mastery' | 'rhythm';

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
  shieldUsedCount?: number;
  reflectionCount?: number;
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
    shieldUsedCount = 0,
    reflectionCount = 0,
  } = params;

  const habitMap = new Map<string, Habit>(habits.map((h) => [h.id, h]));
  const activeCount = habits.filter((h) => !h.archived && h.autonomyStage !== 'mastered').length;
  const autonomyStartedCount = habits.filter(
    (h) => h.autonomyStage === 'autonomy' || h.autonomyStage === 'mastered'
  ).length;
  const masteredCount = habits.filter((h) => h.autonomyStage === 'mastered').length;

  let totalCompletedReps = 0;
  let fullDaysCount = 0;
  let liteRepsCount = 0;
  let morningRepsCount = 0;
  let eveningRepsCount = 0;
  let weekendActiveDaysCount = 0;
  let moodRepsCount = 0;

  const sortedDateKeys = Object.keys(logs).sort();
  let bounceBackCount = 0;
  let prevDayMissedAfterActive = false;

  for (const dateKey of sortedDateKeys) {
    const dayLogs = logs[dateKey];
    if (!dayLogs) continue;

    let completedInDay = 0;
    for (const [habitId, entry] of Object.entries(dayLogs)) {
      if (!entry || entry.skipped) continue;
      const habit = habitMap.get(habitId);
      const isDone = habit ? isHabitLogComplete(habit, entry) : entry.value >= 1;
      if (!isDone) continue;

      completedInDay += 1;
      totalCompletedReps += 1;
      if (entry.liteCompleted) liteRepsCount += 1;
      if (entry.mood) moodRepsCount += 1;
      if (habit?.timeOfDay === 'Morning') morningRepsCount += 1;
      if (habit?.timeOfDay === 'Evening') eveningRepsCount += 1;
    }

    if (completedInDay > 0) {
      const dow = parseDateKey(dateKey).getDay();
      if (dow === 0 || dow === 6) {
        weekendActiveDaysCount += 1;
      }
    }

    const dayStats = getDayStats(dateKey);
    if (dayStats.total > 0 && dayStats.pct >= 100) {
      fullDaysCount += 1;
    }

    if (dayStats.total > 0) {
      if (dayStats.completed === 0) {
        prevDayMissedAfterActive = true;
      } else if (prevDayMissedAfterActive && dayStats.pct >= 60) {
        bounceBackCount += 1;
        prevDayMissedAfterActive = false;
      } else {
        prevDayMissedAfterActive = false;
      }
    }
  }

  const totalReflections = Math.max(reflectionCount, moodRepsCount);
  const bestHabitStreak = habits.reduce(
    (best, h) => Math.max(best, getHabitBestStreak(h)),
    0
  );
  const peakStreak = Math.max(overallStreak, bestHabitStreak);

  const list: KoraMilestone[] = [
    // Category 1: Starting & Consistency (6 badges)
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
      valueLabel: '3',
      unitLabel: dict.milestoneUnitHabits,
      tone: 'emerald',
      current: Math.min(activeCount + masteredCount, 3),
      target: 3,
      unlocked: activeCount + masteredCount >= 3,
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
    {
      id: 'full_days_15',
      category: 'start',
      title: dict.milestoneFullDays15Title,
      description: dict.milestoneFullDays15Desc,
      valueLabel: '15',
      unitLabel: dict.milestoneUnitDays,
      tone: 'violet',
      current: Math.min(fullDaysCount, 15),
      target: 15,
      unlocked: fullDaysCount >= 15,
    },
    {
      id: 'full_days_30',
      category: 'start',
      title: dict.milestoneFullDays30Title,
      description: dict.milestoneFullDays30Desc,
      valueLabel: '30',
      unitLabel: dict.milestoneUnitDays,
      tone: 'gold',
      current: Math.min(fullDaysCount, 30),
      target: 30,
      unlocked: fullDaysCount >= 30,
    },

    // Category 2: Discipline Streaks (7 badges)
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
    {
      id: 'streak_66',
      category: 'streak',
      title: dict.milestoneStreak66Title,
      description: dict.milestoneStreak66Desc,
      valueLabel: '66',
      unitLabel: dict.milestoneUnitDays,
      tone: 'emerald',
      current: Math.min(peakStreak, 66),
      target: 66,
      unlocked: peakStreak >= 66,
    },
    {
      id: 'streak_100',
      category: 'streak',
      title: dict.milestoneStreak100Title,
      description: dict.milestoneStreak100Desc,
      valueLabel: '100',
      unitLabel: dict.milestoneUnitDays,
      tone: 'gold',
      current: Math.min(peakStreak, 100),
      target: 100,
      unlocked: peakStreak >= 100,
    },

    // Category 3: Resilience & Recovery (5 badges)
    {
      id: 'lite_3',
      category: 'resilience',
      title: dict.milestoneLite3Title,
      description: dict.milestoneLite3Desc,
      valueLabel: '3',
      unitLabel: dict.milestoneUnitTimes,
      tone: 'emerald',
      current: Math.min(liteRepsCount, 3),
      target: 3,
      unlocked: liteRepsCount >= 3,
    },
    {
      id: 'lite_10',
      category: 'resilience',
      title: dict.milestoneLite10Title,
      description: dict.milestoneLite10Desc,
      valueLabel: '10',
      unitLabel: dict.milestoneUnitTimes,
      tone: 'emerald',
      current: Math.min(liteRepsCount, 10),
      target: 10,
      unlocked: liteRepsCount >= 10,
    },
    {
      id: 'bounce_back',
      category: 'resilience',
      title: dict.milestoneBounceBackTitle,
      description: dict.milestoneBounceBackDesc,
      valueLabel: '1+',
      unitLabel: dict.milestoneUnitTimes,
      tone: 'coral',
      current: Math.min(bounceBackCount, 1),
      target: 1,
      unlocked: bounceBackCount >= 1,
    },
    {
      id: 'shield_used',
      category: 'resilience',
      title: dict.milestoneShieldUsedTitle,
      description: dict.milestoneShieldUsedDesc,
      valueLabel: '1',
      unitLabel: dict.milestoneUnitTimes,
      tone: 'violet',
      current: Math.min(shieldUsedCount, 1),
      target: 1,
      unlocked: shieldUsedCount >= 1,
    },
    {
      id: 'reflect_7',
      category: 'resilience',
      title: dict.milestoneReflect7Title,
      description: dict.milestoneReflect7Desc,
      valueLabel: '7',
      unitLabel: dict.milestoneUnitDays,
      tone: 'violet',
      current: Math.min(totalReflections, 7),
      target: 7,
      unlocked: totalReflections >= 7,
    },

    // Category 4: Autonomy & Mastery (3 badges)
    {
      id: 'autonomy_start',
      category: 'mastery',
      title: dict.milestoneAutonomyStartTitle,
      description: dict.milestoneAutonomyStartDesc,
      valueLabel: '7d',
      unitLabel: dict.milestoneUnitHabits,
      tone: 'violet',
      current: Math.min(autonomyStartedCount, 1),
      target: 1,
      unlocked: autonomyStartedCount >= 1,
    },
    {
      id: 'mastered_1',
      category: 'mastery',
      title: dict.milestoneMastered1Title,
      description: dict.milestoneMastered1Desc,
      valueLabel: '1',
      unitLabel: dict.milestoneUnitHabits,
      tone: 'gold',
      current: Math.min(masteredCount, 1),
      target: 1,
      unlocked: masteredCount >= 1,
    },
    {
      id: 'mastered_3',
      category: 'mastery',
      title: dict.milestoneMastered3Title,
      description: dict.milestoneMastered3Desc,
      valueLabel: '3',
      unitLabel: dict.milestoneUnitHabits,
      tone: 'gold',
      current: Math.min(masteredCount, 3),
      target: 3,
      unlocked: masteredCount >= 3,
    },

    // Category 5: Daily Rhythm & Community (7 badges -> clean volume/rhythm breakdown)
    {
      id: 'morning_10',
      category: 'rhythm',
      title: dict.milestoneMorning10Title,
      description: dict.milestoneMorning10Desc,
      valueLabel: '10',
      unitLabel: dict.milestoneUnitReps,
      tone: 'gold',
      current: Math.min(morningRepsCount, 10),
      target: 10,
      unlocked: morningRepsCount >= 10,
    },
    {
      id: 'evening_10',
      category: 'rhythm',
      title: dict.milestoneEvening10Title,
      description: dict.milestoneEvening10Desc,
      valueLabel: '10',
      unitLabel: dict.milestoneUnitReps,
      tone: 'violet',
      current: Math.min(eveningRepsCount, 10),
      target: 10,
      unlocked: eveningRepsCount >= 10,
    },
    {
      id: 'weekend_4',
      category: 'rhythm',
      title: dict.milestoneWeekend4Title,
      description: dict.milestoneWeekend4Desc,
      valueLabel: '4',
      unitLabel: dict.milestoneUnitDays,
      tone: 'emerald',
      current: Math.min(weekendActiveDaysCount, 4),
      target: 4,
      unlocked: weekendActiveDaysCount >= 4,
    },
    {
      id: 'checkins_30',
      category: 'rhythm',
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
      category: 'rhythm',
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
      id: 'checkins_365',
      category: 'rhythm',
      title: dict.milestoneCheckins365Title,
      description: dict.milestoneCheckins365Desc,
      valueLabel: '365',
      unitLabel: dict.milestoneUnitReps,
      tone: 'gold',
      current: Math.min(totalCompletedReps, 365),
      target: 365,
      unlocked: totalCompletedReps >= 365,
    },
    {
      id: 'pod_member',
      category: 'rhythm',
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

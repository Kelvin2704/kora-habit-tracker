import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import {
  Calendar as CalendarIcon,
  Check,
  Layers,
  List,
  Lock,
  Play,
  Plus,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getGlassCardStyle,
  getPastel,
  getPebbleShadowStyle,
  RADII,
  ThemePalette,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict, getTimeOfDayLabel } from '../i18n/translations';
import {
  addDays,
  formatShortDate,
  getTodayKey,
  getWeekdayLabels,
  isFutureDate,
  isPastDate,
  parseDateKey,
  toDateKey,
} from '../utils/dates';
import { Habit, HabitLog, TimeOfDay } from '../types/habit';
import {
  getHabitLockedUntil,
  getHabitSlots,
  getSlotPeriod,
  getSlotValue,
  getUnassignedProgress,
  HabitSlot,
  normalizeHHMM,
  parseHHMM,
} from '../utils/schedule';
import { CalendarHeader } from '../components/CalendarHeader';
import { AnimatedFilterStage } from '../components/AnimatedFilterStage';
import { FolderTabOption, FolderTabsSheet } from '../components/FolderTabsSheet';
import { WeeklyStoryModal } from '../components/WeeklyStoryModal';
import { RitualFlowModal, RitualQueueItem } from '../components/RitualFlowModal';
import { getDailyAtomicQuote } from '../data/atomicQuotes';
import { HabitIcon } from '../components/HabitIcon';
import { StackHabitItem, SwipeableHabitDeck } from '../components/SwipeableHabitDeck';
import { TimelineHabitRow } from '../components/TimelineHabitRow';

interface TodayScreenProps {
  onOpenHabitDetail: (habitId: string) => void;
  onOpenCreateHabit: () => void;
  onOpenQuickActions: (habit: Habit, slot?: HabitSlot) => void;
  onOpenHabitsLibrary?: () => void;
  onOpenPodDetail?: (podId: string) => void;
  onStartFocus?: (habit: Habit, slot?: HabitSlot) => void;
}

const PERIOD_ORDER: Record<TimeOfDay, number> = {
  Anytime: 0,
  Morning: 1,
  Afternoon: 2,
  Evening: 3,
};

const AnimatedProgressRing: React.FC<{
  pct: number;
  completed: number;
  total: number;
  theme: ThemePalette;
}> = ({ pct, completed, total, theme }) => {
  const radius = 33;
  const circumference = 2 * Math.PI * radius;

  const animVal = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [displayPct, setDisplayPct] = useState(0);

  useEffect(() => {
    const id = animVal.addListener(({ value }) => {
      setDisplayPct(Math.round(value));
    });
    return () => animVal.removeListener(id);
  }, [animVal]);

  useEffect(() => {
    Animated.timing(animVal, {
      toValue: pct,
      duration: 560,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    if (pct === 100) {
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 1.07,
          useNativeDriver: true,
          damping: 10,
          stiffness: 260,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          damping: 12,
          stiffness: 220,
        }),
      ]).start();
    }
  }, [pct, animVal, scaleAnim]);

  const dashOffset = circumference - (displayPct / 100) * circumference;

  return (
    <Animated.View
      style={[styles.ringWrap, { transform: [{ scale: scaleAnim }] }]}
    >
      <Svg width={80} height={80} viewBox="0 0 80 80">
        <Circle
          cx={40}
          cy={40}
          r={radius}
          fill="none"
          stroke={theme.surfaceSubtle}
          strokeWidth={6}
        />
        <Circle
          cx={40}
          cy={40}
          r={radius}
          fill="none"
          stroke={displayPct === 100 ? '#22C55E' : '#10B981'}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={dashOffset}
          rotation={-90}
          origin="40, 40"
        />
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={[styles.ringCount, { color: theme.textPrimary }]}>
          {completed}/{total}
        </Text>
        <Text style={[styles.ringPctSub, { color: theme.textSecondary }]}>
          {displayPct}%
        </Text>
      </View>
    </Animated.View>
  );
};

const AnimatedPeriodRow: React.FC<{
  label: string;
  filled: boolean;
  compact: boolean;
  theme: ThemePalette;
}> = ({ label, filled, compact, theme }) => {
  const fillAnim = useRef(new Animated.Value(filled ? 100 : 0)).current;

  useEffect(() => {
    Animated.timing(fillAnim, {
      toValue: filled ? 100 : 0,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [filled, fillAnim]);

  return (
    <View style={[styles.periodRow, compact && styles.compactTimelineIndent]}>
      <View
        style={[
          styles.nowDashedTrack,
          compact && styles.compactTrackLeft,
          { borderColor: theme.lineMuted },
        ]}
      />
      <View
        style={[styles.periodMintTrack, compact && styles.compactTrackLeft]}
        pointerEvents="none"
      >
        <Animated.View
          style={[
            styles.periodMintFill,
            {
              backgroundColor: theme.mint,
              height: fillAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
      <Text style={[styles.periodLabel, { color: theme.textSecondary }]}>
        {label}
      </Text>
    </View>
  );
};

export const TodayScreen: React.FC<TodayScreenProps> = ({
  onOpenHabitDetail,
  onOpenCreateHabit,
  onOpenQuickActions,
  onOpenHabitsLibrary,
  onOpenPodDetail,
  onStartFocus,
}) => {
  const {
    state,
    theme,
    selectedDateKey,
    nowTime: nowStr,
    setSelectedDateKey,
    getScheduledHabitsForDate,
    getLog,
    isHabitCompleted,
    getDayStats,
    getOverallStreak,
    getHabitStreak,
    streakShields,
    isYesterdayAtRisk,
    protectYesterdayWithShield,
    toggleCheckin,
    incrementHabit,
    changeHabitSlot,
    toggleSkipHabit,
    myPods,
    currentUserId,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);
  const compact = useWindowDimensions().width < 380;
  const [todayFilter, setTodayFilter] = useState<'all' | 'personal' | 'pod'>('all');
  const [soloTab, setSoloTab] = useState<'upcoming' | 'done'>('upcoming');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [viewMode, setViewMode] = useState<'timeline' | 'stack'>('stack');
  const [exitingRows, setExitingRows] = useState<Record<string, boolean>>({});
  const exitTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [storyOpen, setStoryOpen] = useState(0 > 1);
  const [ritualOpen, setRitualOpen] = useState(false);
  const [carouselWidth, setCarouselWidth] = useState(0);
  const carouselRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const carouselDotAnims = useRef([
    new Animated.Value(1),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;
  const viewSliderX = useRef(new Animated.Value(30)).current;
  const viewSlideX = useRef(new Animated.Value(0)).current;
  const viewOpacity = useRef(new Animated.Value(1)).current;
  const prevViewModeRef = useRef<'timeline' | 'stack'>('stack');

  useEffect(() => {
    Animated.parallel(
      carouselDotAnims.map((anim, i) =>
        Animated.timing(anim, {
          toValue: i === carouselIdx ? 1 : 0,
          duration: 280,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: false,
        })
      )
    ).start();
  }, [carouselIdx, carouselDotAnims]);

  useEffect(() => {
    return () => {
      Object.values(exitTimersRef.current).forEach(clearTimeout);
    };
  }, []);

  // Ensure web CSS scroll-snap settling always updates the active dot even if RNW drops throttled events
  useEffect(() => {
    if (Platform.OS !== 'web' || carouselWidth <= 0) return;
    const scroller = carouselRef.current as unknown as {
      getScrollableNode?: () => HTMLElement | null;
    } | null;
    const node = scroller?.getScrollableNode?.();
    if (!node || typeof node.addEventListener !== 'function') return;

    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    const syncFromScrollLeft = () => {
      const page = Math.max(
        0,
        Math.min(3, Math.round(node.scrollLeft / carouselWidth))
      );
      setCarouselIdx((prev) => (prev === page ? prev : page));
    };
    const onNativeScroll = () => {
      syncFromScrollLeft();
      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = setTimeout(syncFromScrollLeft, 90);
    };

    node.addEventListener('scroll', onNativeScroll, { passive: true });
    node.addEventListener('scrollend', syncFromScrollLeft, { passive: true });
    return () => {
      if (settleTimer) clearTimeout(settleTimer);
      node.removeEventListener('scroll', onNativeScroll);
      node.removeEventListener('scrollend', syncFromScrollLeft);
    };
  }, [carouselWidth]);

  const runTimelineRowAction = (
    item: {
      habit: Habit;
      log: HabitLog;
      slot?: HabitSlot;
      itemIsDone: boolean;
    },
    kind: 'toggle' | 'increment'
  ) => {
    const rowKey = `${item.habit.id}:${item.slot?.time ?? 'daily'}`;
    if (exitingRows[rowKey] !== undefined) return;

    const commit = () => {
      if (kind === 'toggle') {
        if (item.slot) changeHabitSlot(item.habit.id, item.slot.time, 'toggle');
        else toggleCheckin(item.habit.id, 'timeline');
      } else {
        if (item.slot) changeHabitSlot(item.habit.id, item.slot.time, 1);
        else incrementHabit(item.habit.id, 1);
      }
    };

    const lockedUntil = isToday
      ? getHabitLockedUntil(item.habit, nowStr, item.slot?.time)
      : 'locked';
    if (!isToday || lockedUntil || item.log.skipped) {
      commit();
      return;
    }

    const target = item.slot?.target ?? item.habit.target;
    const isCounter = item.habit.type === 'counter' && (!item.slot || target > 1);
    const willFlipDone =
      kind === 'toggle'
        ? !(isCounter && item.itemIsDone)
        : !item.itemIsDone && item.log.value + 1 >= target;
    const filtersByDone = isSoloFolderMode || statusFilter !== 'all';

    if (!filtersByDone || !willFlipDone) {
      commit();
      return;
    }

    const nextDone = !item.itemIsDone;
    setExitingRows((prev) => ({ ...prev, [rowKey]: nextDone }));
    exitTimersRef.current[rowKey] = setTimeout(() => {
      delete exitTimersRef.current[rowKey];
      setExitingRows((prev) => {
        if (prev[rowKey] === undefined) return prev;
        const next = { ...prev };
        delete next[rowKey];
        return next;
      });
      commit();
    }, 320);
  };

  useEffect(() => {
    if (prevViewModeRef.current === viewMode) return;
    const dir = viewMode === 'stack' ? 1 : -1;
    prevViewModeRef.current = viewMode;
    // Match content slide direction to the viewModeSlider direction
    viewSlideX.setValue(-dir * 34);
    viewOpacity.setValue(0.35);
    Animated.parallel([
      Animated.timing(viewSliderX, {
        toValue: viewMode === 'stack' ? 30 : 0,
        duration: 340,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(viewSlideX, {
        toValue: 0,
        duration: 240,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(viewOpacity, {
        toValue: 1,
        duration: 230,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [viewMode, viewSliderX, viewSlideX, viewOpacity]);
  const selectedDate = parseDateKey(selectedDateKey);
  const isToday = selectedDateKey === getTodayKey();
  const isFuture = isFutureDate(selectedDateKey);
  const isPast = isPastDate(selectedDateKey);
  const dateLabel = formatShortDate(selectedDate, lang);
  const stats = getDayStats(selectedDateKey);
  const scheduled = getScheduledHabitsForDate(selectedDateKey);

  const findLinkedPod = (habit: Habit) =>
    myPods.find((pod) => {
      const myMem = pod.members.find((m) => m.userId === currentUserId);
      return (
        myMem?.habitId === habit.id ||
        (pod.blueprintId && habit.sourceBlueprintId === pod.blueprintId) ||
        pod.habitName.trim().toLowerCase() === habit.name.trim().toLowerCase()
      );
    });

  const podCount = scheduled.filter((h) => Boolean(findLinkedPod(h))).length;
  const personalCount = scheduled.length - podCount;
  const activeFilter = myPods.length > 0 ? todayFilter : 'all';
  const filteredScheduled =
    activeFilter === 'all'
      ? scheduled
      : scheduled.filter((h) => {
          const isPod = Boolean(findLinkedPod(h));
          return activeFilter === 'pod' ? isPod : !isPod;
        });

  const ordered = filteredScheduled.flatMap<{
    habit: Habit;
    log: HabitLog;
    slot?: HabitSlot;
    period: TimeOfDay;
    time: string;
    unassigned?: boolean;
  }>((habit) => {
    const log = isFuture ? { value: 0, skipped: false } : getLog(selectedDateKey, habit.id);
    const slots = log.skipped ? [] : getHabitSlots(habit);
    if (!slots.length) {
      return [
        {
          habit,
          log,
          period: habit.timeOfDay,
          time: normalizeHHMM(habit.time) ?? (habit.time || '08:00'),
        },
      ];
    }
    const unassigned = getUnassignedProgress(log, slots) > 0;
    return slots.map((slot) => ({
      habit,
      slot,
      period: getSlotPeriod(slot.time),
      time: slot.time,
      log: { value: getSlotValue(log, slot), skipped: false, liteCompleted: log.liteCompleted },
      unassigned,
    }));
  }).sort((a, b) =>
    PERIOD_ORDER[a.period] - PERIOD_ORDER[b.period] ||
    parseHHMM(a.time, 480) - parseHHMM(b.time, 480)
  );

  const orderedWithState = ordered.map((item) => ({
    ...item,
    itemIsDone:
      !isFuture &&
      (item.slot
        ? item.log.value >= item.slot.target
        : isHabitCompleted(item.habit, item.log)),
  }));
  const isSoloFolderMode = myPods.length === 0;
  const soloUpcomingItems = orderedWithState.filter((item) => !item.itemIsDone);
  const soloDoneItems = orderedWithState.filter((item) => item.itemIsDone);
  const tabPendingCount = soloUpcomingItems.length;
  const tabDoneCount = soloDoneItems.length;
  const visibleOrdered = isSoloFolderMode
    ? soloTab === 'upcoming'
      ? soloUpcomingItems
      : soloDoneItems
    : statusFilter === 'all'
    ? orderedWithState
    : orderedWithState.filter((item) =>
        statusFilter === 'done' ? item.itemIsDone : !item.itemIsDone
      );

  // In Stack mode, surface actionable unlocked pending habits before locked or completed cards
  const stackOrdered = [...visibleOrdered].sort((a, b) => {
    const rankOf = (item: typeof visibleOrdered[number]) => {
      if (item.itemIsDone) return 2;
      if (isToday && getHabitLockedUntil(item.habit, nowStr, item.slot?.time)) {
        return 1;
      }
      return 0;
    };
    return rankOf(a) - rankOf(b);
  });

  const folderTabs: FolderTabOption<string>[] = isSoloFolderMode
    ? [
        {
          key: 'upcoming',
          label: `${dict.todayTabUpcoming} (${soloUpcomingItems.length})`,
        },
        {
          key: 'done',
          label: `${dict.todayTabDone} (${soloDoneItems.length})`,
        },
      ]
    : [
        {
          key: 'all',
          label: `${dict.todayFilterAll} (${scheduled.length})`,
        },
        {
          key: 'personal',
          label: `${dict.todayFilterPersonal} (${personalCount})`,
        },
        {
          key: 'pod',
          label: `${dict.todayFilterPod} (${podCount})`,
          icon: (
            <Users
              size={12}
              color={activeFilter === 'pod' ? theme.brand : theme.textSecondary}
              strokeWidth={2.2}
            />
          ),
        },
      ];

  let lastPeriod: TimeOfDay | null = null;
  let nowMarkerInserted = false;
  let firstPendingFound = false;

  const userName = state.profile.name;
  const headerHeadline = isFuture
    ? dict.habitsPlanned(scheduled.length)
    : scheduled.length === 0
    ? isPast
      ? dict.noHabitsPastTitle
      : dict.readyToStart(userName)
    : stats.pct === 100
    ? dict.allDone(userName)
    : dict.completedOf(stats.completed, stats.activeTotal, userName);

  // Slide 2 data: Next actionable or upcoming focus habit
  const nextFocusItem =
    stackOrdered.find((item) => !item.itemIsDone) ?? stackOrdered[0];

  // Ordered pending ritual queue (places stacked habits directly after their anchor)
  const ritualQueue: RitualQueueItem[] = (() => {
    const raw = soloUpcomingItems
      .filter((item) => !(isToday && getHabitLockedUntil(item.habit, nowStr, item.slot?.time)))
      .map((item) => ({ habit: item.habit, slot: item.slot }));
    const seen = new Set<string>();
    const out: RitualQueueItem[] = [];
    const appendWithDependents = (entry: RitualQueueItem) => {
      const k = `${entry.habit.id}_${entry.slot?.time ?? ''}`;
      if (seen.has(k)) return;
      seen.add(k);
      out.push(entry);
      raw
        .filter((r) => r.habit.stackAfterHabitId === entry.habit.id)
        .forEach(appendWithDependents);
    };
    raw
      .filter(
        (r) =>
          !r.habit.stackAfterHabitId ||
          !raw.some((a) => a.habit.id === r.habit.stackAfterHabitId)
      )
      .forEach(appendWithDependents);
    raw.forEach(appendWithDependents);
    return out;
  })();
  const ritualTotalMins = ritualQueue.reduce(
    (sum, item) => sum + Math.max(2, item.habit.duration || 5),
    0
  );
  const nextFocusLockedUntil =
    nextFocusItem && isToday
      ? getHabitLockedUntil(nextFocusItem.habit, nowStr, nextFocusItem.slot?.time)
      : null;

  // Slide 3 data: 7-day rolling consistency widget
  const weekdayShort = getWeekdayLabels(lang);
  const todayAnchor = parseDateKey(getTodayKey());
  const rolling7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = addDays(todayAnchor, i - 6);
    const key = toDateKey(d);
    const dayStat = getDayStats(key);
    const dowIdx = (d.getDay() + 6) % 7;
    return {
      key,
      label: weekdayShort[dowIdx],
      pct: dayStat.pct,
      completed: dayStat.completed,
      isTodayCell: key === getTodayKey(),
    };
  });
  const avg7Pct = Math.round(
    rolling7Days.reduce((acc, d) => acc + d.pct, 0) / 7
  );
  const weeklyCheckins = rolling7Days.reduce((acc, d) => acc + d.completed, 0);
  const dailyQuote = getDailyAtomicQuote(selectedDateKey, lang);

  const jumpCarouselTo = (idx: number) => {
    setCarouselIdx(idx);
    if (carouselWidth > 0) {
      carouselRef.current?.scrollTo({ x: idx * carouselWidth, animated: true });
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Borderless iOS Smart-Stack Style Overview Carousel */}
      <View
        style={[
          styles.summaryCard,
          {
            backgroundColor: theme.isDark
              ? theme.card
              : 'rgba(255, 255, 255, 0.88)',
          },
          getPebbleShadowStyle(theme),
          glassCard,
        ]}
      >
        <View
          pointerEvents="none"
          style={[
            styles.summaryBubbleTop,
            Platform.OS === 'web' && ({ filter: 'blur(38px)' } as object),
            {
              backgroundColor:
                stats.pct >= 100 ? theme.mintSoft : theme.brandLight,
            },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.summaryBubbleBottom,
            Platform.OS === 'web' && ({ filter: 'blur(38px)' } as object),
            { backgroundColor: theme.amberSoft },
          ]}
        />

        <View
          onLayout={(e) => {
            const w = Math.round(e.nativeEvent.layout.width);
            if (w > 0 && w !== carouselWidth) setCarouselWidth(w);
          }}
        >
          <ScrollView
            ref={carouselRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={1}
            onScroll={(e) => {
              if (carouselWidth <= 0) return;
              const page = Math.max(
                0,
                Math.min(3, Math.round(e.nativeEvent.contentOffset.x / carouselWidth))
              );
              setCarouselIdx((prev) => (prev === page ? prev : page));
            }}
            onMomentumScrollEnd={(e) => {
              if (carouselWidth <= 0) return;
              const page = Math.max(
                0,
                Math.min(3, Math.round(e.nativeEvent.contentOffset.x / carouselWidth))
              );
              setCarouselIdx((prev) => (prev === page ? prev : page));
            }}
            style={
              Platform.OS === 'web'
                ? ({ scrollSnapType: 'x mandatory' } as object)
                : undefined
            }
          >
            {/* Slide 0: Daily Atomic Habits Philosophy Quote */}
            <View
              style={[
                styles.carouselSlide,
                carouselWidth > 0 && { width: carouselWidth },
                Platform.OS === 'web' && ({ scrollSnapAlign: 'start' } as object),
              ]}
            >
              <View style={styles.summaryTopRow}>
                <View style={styles.summaryLeft}>
                  <Text style={[styles.dateLabel, { color: theme.brand }]}>
                    {dict.atomicQuoteKicker}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.quoteHeadline, { color: theme.textPrimary }]}
                  >
                    “{dailyQuote.quote}”
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.previewNote, { color: theme.textSecondary }]}
                  >
                    {dailyQuote.takeaway}
                  </Text>
                </View>

                <View
                  style={[
                    styles.quoteBadgeBtn,
                    { backgroundColor: theme.brandLight },
                  ]}
                >
                  <Sparkles size={20} color={theme.brand} strokeWidth={2.2} />
                </View>
              </View>
            </View>

            {/* Slide 1: Daily Progress Ring */}
            <View
              style={[
                styles.carouselSlide,
                carouselWidth > 0 && { width: carouselWidth },
                Platform.OS === 'web' && ({ scrollSnapAlign: 'start' } as object),
              ]}
            >
              <View style={styles.summaryTopRow}>
                <View style={styles.summaryLeft}>
                  <Text style={[styles.dateLabel, { color: isToday ? theme.brand : theme.textSecondary }]}>
                    {isToday ? `${dict.todayBadge} · ${dateLabel}` : dateLabel}
                  </Text>
                  <Text numberOfLines={2} style={[styles.headline, { color: theme.textPrimary }]}>
                    {headerHeadline}
                  </Text>
                  {(isFuture || isPast || stats.skipped > 0) && (
                    <View style={styles.streakRow}>
                      {isFuture ? (
                        <Text style={[styles.previewNote, { color: theme.textSecondary }]}>
                          {dict.schedulePreview}
                        </Text>
                      ) : isPast ? (
                        <Text style={[styles.previewNote, { color: theme.textSecondary }]}>
                          {dict.historyPreview}
                        </Text>
                      ) : (
                        <Text style={[styles.restText, { color: theme.textSecondary }]}>
                          {dict.restCount(stats.skipped)}
                        </Text>
                      )}
                    </View>
                  )}
                </View>

                {isFuture ? (
                  <View
                    style={[
                      styles.upcomingCircle,
                      { backgroundColor: theme.surfaceSubtle },
                    ]}
                  >
                    <CalendarIcon
                      size={25}
                      color={theme.textSecondary}
                      strokeWidth={1.9}
                    />
                  </View>
                ) : (
                  <AnimatedProgressRing
                    pct={stats.pct}
                    completed={stats.completed}
                    total={stats.activeTotal}
                    theme={theme}
                  />
                )}
              </View>
            </View>

            {/* Slide 2: Next Focus / Quick Action Widget */}
            <View
              style={[
                styles.carouselSlide,
                carouselWidth > 0 && { width: carouselWidth },
                Platform.OS === 'web' && ({ scrollSnapAlign: 'start' } as object),
              ]}
            >
              {nextFocusItem ? (
                <View style={styles.summaryTopRow}>
                  <View style={styles.summaryLeft}>
                    <Text style={[styles.dateLabel, { color: theme.brand }]}>
                      {dict.overviewNextFocusTag}
                    </Text>
                    <Text
                      numberOfLines={2}
                      style={[styles.headline, { color: theme.textPrimary }]}
                    >
                      {nextFocusItem.itemIsDone
                        ? dict.overviewNextFocusAllDone
                        : nextFocusItem.habit.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.previewNote, { color: theme.textSecondary }]}
                    >
                      {nextFocusItem.itemIsDone
                        ? dict.overviewNextFocusSub(stats.completed, stats.activeTotal)
                        : `${
                            nextFocusItem.slot?.time ??
                            (nextFocusItem.habit.timeOfDay === 'Anytime'
                              ? dict.Anytime
                              : nextFocusItem.habit.time || '08:00')
                          } · ${
                            nextFocusItem.habit.type === 'counter'
                              ? `${nextFocusItem.log.value}/${nextFocusItem.slot?.target ?? nextFocusItem.habit.target} ${nextFocusItem.habit.unit}`
                              : `${nextFocusItem.habit.duration || 15} ${dict.minUnit}`
                          }`}
                    </Text>
                  </View>

                  <Pressable
                    disabled={!!nextFocusLockedUntil || isFuture || isPast}
                    onPress={() => {
                      if (!nextFocusItem) return;
                      if (nextFocusItem.itemIsDone) {
                        onOpenHabitDetail(nextFocusItem.habit.id);
                      } else if (nextFocusItem.habit.type === 'counter') {
                        if (nextFocusItem.slot) {
                          changeHabitSlot(nextFocusItem.habit.id, nextFocusItem.slot.time, 1);
                        } else {
                          incrementHabit(nextFocusItem.habit.id, 1);
                        }
                      } else if (nextFocusItem.slot) {
                        changeHabitSlot(nextFocusItem.habit.id, nextFocusItem.slot.time, 'toggle');
                      } else {
                        toggleCheckin(nextFocusItem.habit.id);
                      }
                    }}
                    style={({ pressed }) => {
                      const focusPastel = getPastel(nextFocusItem.habit.color, theme.isDark);
                      return [
                        styles.focusWidgetBtn,
                        WEB_EASE_TRANSITION,
                        Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                        {
                          backgroundColor: nextFocusItem.itemIsDone
                            ? '#22C55E'
                            : nextFocusLockedUntil
                            ? theme.surfaceSubtle
                            : focusPastel.bg,
                          opacity: pressed ? 0.78 : 1,
                        },
                      ];
                    }}
                  >
                    {nextFocusItem.itemIsDone ? (
                      <Check size={24} color="#FFFFFF" strokeWidth={2.8} />
                    ) : nextFocusLockedUntil ? (
                      <View style={{ alignItems: 'center', gap: 2 }}>
                        <Lock size={16} color={theme.textSecondary} strokeWidth={2.2} />
                        <Text style={[styles.focusLockTime, { color: theme.textSecondary }]}>
                          {nextFocusLockedUntil}
                        </Text>
                      </View>
                    ) : (
                      <HabitIcon
                        name={nextFocusItem.habit.icon}
                        size={26}
                        color={getPastel(nextFocusItem.habit.color, theme.isDark).fg}
                      />
                    )}
                  </Pressable>
                </View>
              ) : (
                <View style={styles.summaryTopRow}>
                  <View style={styles.summaryLeft}>
                    <Text style={[styles.dateLabel, { color: theme.brand }]}>
                      {dict.overviewNextFocusTag}
                    </Text>
                    <Text style={[styles.headline, { color: theme.textPrimary }]}>
                      {dict.noHabits}
                    </Text>
                    <Text style={[styles.previewNote, { color: theme.textSecondary }]}>
                      {dict.noHabitsSub}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.focusWidgetBtn,
                      { backgroundColor: theme.brandLight },
                    ]}
                  >
                    <Sparkles size={24} color={theme.brand} strokeWidth={2.2} />
                  </View>
                </View>
              )}
            </View>

            {/* Slide 3: 7-Day Rolling Consistency Widget */}
            <View
              style={[
                styles.carouselSlide,
                carouselWidth > 0 && { width: carouselWidth },
                Platform.OS === 'web' && ({ scrollSnapAlign: 'start' } as object),
              ]}
            >
              <View style={styles.weeklyWidgetWrap}>
                <View style={styles.weeklyHeaderRow}>
                  <Text style={[styles.dateLabel, { color: theme.brand }]}>
                    {dict.overviewWeeklyTag}
                  </Text>
                  <View style={styles.weeklyMetaPills}>
                    <Text style={[styles.weeklyMetaText, { color: theme.textPrimary }]}>
                      {dict.overviewWeeklyAvg(avg7Pct)}
                    </Text>
                    <Pressable
                      onPress={() => setStoryOpen(true)}
                      style={({ pressed }) => [
                        BADGE_XS,
                        {
                          backgroundColor: theme.brandLight,
                          opacity: pressed ? 0.78 : 1,
                        },
                      ]}
                    >
                      <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                        {dict.weeklyStoryBtn} ›
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <View style={styles.weeklyBarsRow}>
                  {rolling7Days.map((day) => {
                    const barColor =
                      day.pct === 0
                        ? theme.surfaceHover
                        : day.pct >= 100
                        ? '#22C55E'
                        : '#10B981';
                    return (
                      <View key={day.key} style={styles.weeklyDayCol}>
                        <View
                          style={[
                            styles.weeklyBarTrack,
                            { backgroundColor: theme.surfaceSubtle },
                          ]}
                        >
                          <View
                            style={[
                              styles.weeklyBarFill,
                              {
                                height: `${Math.max(day.pct > 0 ? 18 : 10, day.pct)}%`,
                                backgroundColor: barColor,
                              },
                            ]}
                          />
                        </View>
                        <Text
                          style={[
                            styles.weeklyDayLabel,
                            {
                              color: day.isTodayCell ? theme.brand : theme.textSecondary,
                              fontFamily: day.isTodayCell ? FONTS.bold : FONTS.medium,
                            },
                          ]}
                        >
                          {day.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            </View>
          </ScrollView>
        </View>

        {/* iOS Widget Pagination Dots (Smooth animated pill morph on scroll & tap) */}
        <View style={styles.carouselDotsRow}>
          {[0, 1, 2, 3].map((idx) => {
            const anim = carouselDotAnims[idx];
            const dotWidth = anim.interpolate({
              inputRange: [0, 1],
              outputRange: [6, 20],
            });
            const dotBg = anim.interpolate({
              inputRange: [0, 1],
              outputRange: [theme.surfaceHover, theme.brand],
            });
            const dotOpacity = anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.65, 1],
            });
            return (
              <Pressable
                key={idx}
                onPress={() => jumpCarouselTo(idx)}
                hitSlop={8}
                style={({ pressed }) => [
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  { opacity: pressed ? 0.72 : 1, paddingVertical: 2 },
                ]}
              >
                <Animated.View
                  style={[
                    styles.carouselDot,
                    {
                      width: dotWidth,
                      backgroundColor: dotBg,
                      opacity: dotOpacity,
                    },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Navigable Calendar Strip + Expandable Month */}
      <CalendarHeader />

      {/* Streak Shield Rescue Banner (when yesterday broke a chain & user has shields) */}
      {isYesterdayAtRisk && streakShields.count > 0 && (
        <View
          style={[
            styles.shieldBannerCard,
            {
              backgroundColor: theme.isDark
                ? 'rgba(14, 165, 233, 0.14)'
                : 'rgba(224, 242, 254, 0.92)',
              borderColor: theme.isDark
                ? 'rgba(56, 189, 248, 0.34)'
                : 'rgba(14, 165, 233, 0.25)',
            },
          ]}
        >
          <View style={styles.shieldBannerTop}>
            <View
              style={[
                styles.shieldBannerIconBox,
                { backgroundColor: 'rgba(14, 165, 233, 0.16)' },
              ]}
            >
              <Shield size={17} color="#0284C7" strokeWidth={2.3} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.shieldBannerTitle, { color: theme.textPrimary }]}>
                {dict.shieldProtectBannerTitle}
              </Text>
              <Text style={[styles.shieldBannerSub, { color: theme.textSecondary }]}>
                {dict.shieldProtectBannerBody(streakShields.count)}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={protectYesterdayWithShield}
            style={({ pressed }) => [
              styles.shieldBannerBtn,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              { opacity: pressed ? 0.84 : 1 },
            ]}
          >
            <Shield size={14} color="#FFFFFF" strokeWidth={2.3} />
            <Text style={styles.shieldBannerBtnText}>{dict.shieldProtectCta}</Text>
          </Pressable>
        </View>
      )}

      {/* Connected Folder Tabs + White Timeline Sheet */}
      {scheduled.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.card },
            getPebbleShadowStyle(theme),
            glassCard,
          ]}
        >
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
            {isPast ? dict.noHabitsPastTitle : dict.noHabits}
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            {isPast ? dict.noHabitsPastSub : dict.noHabitsSub}
          </Text>
          {isPast ? (
            <View style={styles.emptyActions}>
              <Pressable
                onPress={() => setSelectedDateKey(getTodayKey())}
                style={({ pressed }) => [
                  styles.emptySecondaryBtn,
                  WEB_EASE_TRANSITION,
                  {
                    backgroundColor: theme.brandLight,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Text style={[styles.emptySecondaryText, { color: theme.brand }]}>
                  {dict.jumpToday}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.emptyActions}>
              <Pressable
                onPress={onOpenCreateHabit}
                style={({ pressed }) => [
                  styles.emptyPrimaryBtn,
                  { backgroundColor: theme.brand, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Plus size={15} color="#FFFFFF" strokeWidth={2.5} />
                <Text style={styles.emptyPrimaryText}>{dict.createFirstCta}</Text>
              </Pressable>
              {onOpenHabitsLibrary && (
                <Pressable
                  onPress={onOpenHabitsLibrary}
                  style={({ pressed }) => [
                    styles.emptySecondaryBtn,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.emptySecondaryText, { color: theme.brand }]}>
                    {dict.browseLibraryCta}
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      ) : (
        <FolderTabsSheet
          tabs={folderTabs}
          activeKey={isSoloFolderMode ? soloTab : activeFilter}
          onChange={(nextKey) => {
            if (isSoloFolderMode) {
              setSoloTab(nextKey as 'upcoming' | 'done');
            } else {
              setTodayFilter(nextKey as 'all' | 'personal' | 'pod');
            }
          }}
          theme={theme}
        >
          {(isSoloFolderMode ? scheduled.length > 0 : orderedWithState.length > 0) && (
            <View style={styles.sheetToolbarRow}>
              {!isSoloFolderMode ? (
                <View style={styles.statusFilterGroup}>
                  {(
                    [
                      { key: 'all', label: dict.filterStatusAll },
                      { key: 'pending', label: `${dict.filterStatusPending} (${tabPendingCount})` },
                      { key: 'done', label: `${dict.filterStatusDone} (${tabDoneCount})` },
                    ] as const
                  ).map((st) => {
                    const active = statusFilter === st.key;
                    return (
                      <Pressable
                        key={st.key}
                        onPress={() => setStatusFilter(st.key)}
                        style={({ pressed }) => [
                          styles.statusChip,
                          WEB_EASE_TRANSITION,
                          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                          {
                            backgroundColor: active
                              ? theme.brandLight
                              : theme.surfaceSubtle,
                            opacity: pressed ? 0.78 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusChipText,
                            {
                              color: active ? theme.brand : theme.textSecondary,
                              fontFamily: active ? FONTS.bold : FONTS.medium,
                            },
                          ]}
                        >
                          {st.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <Text style={[styles.sheetToolbarLabel, { color: theme.textSecondary }]}>
                  {viewMode === 'stack' ? dict.todayViewStack : dict.dailyTimeline} · {visibleOrdered.length}
                </Text>
              )}

              <View
                style={[
                  styles.viewModeSwitch,
                  { backgroundColor: theme.surfaceSubtle },
                ]}
              >
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.viewModeSlider,
                    {
                      backgroundColor: theme.ink,
                      transform: [{ translateX: viewSliderX }],
                    },
                  ]}
                />
                <Pressable
                  accessibilityLabel={dict.todayViewTimeline}
                  onPress={() => setViewMode('timeline')}
                  style={({ pressed }) => [
                    styles.viewModeBtn,
                    WEB_EASE_TRANSITION,
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    { opacity: pressed ? 0.78 : 1, zIndex: 2 },
                  ]}
                >
                  <List
                    size={15}
                    color={
                      viewMode === 'timeline'
                        ? theme.isDark
                          ? '#1C1917'
                          : '#FFFFFF'
                        : theme.textSecondary
                    }
                    strokeWidth={2.2}
                  />
                </Pressable>
                <Pressable
                  accessibilityLabel={dict.todayViewStack}
                  onPress={() => setViewMode('stack')}
                  style={({ pressed }) => [
                    styles.viewModeBtn,
                    WEB_EASE_TRANSITION,
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    { opacity: pressed ? 0.78 : 1, zIndex: 2 },
                  ]}
                >
                  <Layers
                    size={15}
                    color={
                      viewMode === 'stack'
                        ? theme.isDark
                          ? '#1C1917'
                          : '#FFFFFF'
                        : theme.textSecondary
                    }
                    strokeWidth={2.2}
                  />
                </Pressable>
              </View>
            </View>
          )}
          <AnimatedFilterStage
            filterKey={`${isSoloFolderMode ? soloTab : `${activeFilter}:${statusFilter}`}:${viewMode}`}
            orderIndex={
              viewMode === 'stack'
                ? statusFilter === 'done'
                  ? 2
                  : statusFilter === 'pending'
                  ? 1
                  : 0
                : 10 + (statusFilter === 'done' ? 2 : statusFilter === 'pending' ? 1 : 0)
            }
            backgroundColor={theme.isGlass ? 'transparent' : theme.card}
          >
          {isToday && ritualQueue.length >= 2 && (!isSoloFolderMode || soloTab === 'upcoming') && statusFilter !== 'done' && (
            <Pressable
              onPress={() => setRitualOpen(true)}
              style={({ pressed }) => [
                styles.ritualLaunchPill,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  backgroundColor: theme.brandLight,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Play size={13} color={theme.brand} strokeWidth={2.5} />
              <Text style={[styles.ritualLaunchText, { color: theme.brand }]}>
                {dict.ritualLaunchBtn(ritualQueue.length, ritualTotalMins)}
              </Text>
            </Pressable>
          )}
          {visibleOrdered.length === 0 ? (
            <View style={styles.sheetEmptyInner}>
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                {isSoloFolderMode
                  ? soloTab === 'upcoming'
                    ? dict.allDone(userName)
                    : dict.noHabits
                  : statusFilter === 'pending' && tabPendingCount === 0 && tabDoneCount > 0
                  ? dict.allDone(userName)
                  : activeFilter === 'pod'
                  ? dict.todayFilterPod
                  : dict.todayFilterPersonal}
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                {isSoloFolderMode && soloTab === 'upcoming' && soloDoneItems.length > 0
                  ? `${stats.completed}/${stats.activeTotal}`
                  : statusFilter === 'pending' && tabPendingCount === 0 && tabDoneCount > 0
                  ? `${tabDoneCount} ${dict.filterStatusDone.toLowerCase()}`
                  : dict.noHabitsPastSub}
              </Text>
              <View style={styles.emptyActions}>
                <Pressable
                  onPress={() =>
                    isSoloFolderMode
                      ? setSoloTab(soloTab === 'upcoming' ? 'done' : 'upcoming')
                      : statusFilter !== 'all'
                      ? setStatusFilter('all')
                      : setTodayFilter('all')
                  }
                  style={({ pressed }) => [
                    styles.emptySecondaryBtn,
                    WEB_EASE_TRANSITION,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.emptySecondaryText, { color: theme.brand }]}>
                    {isSoloFolderMode
                      ? soloTab === 'upcoming'
                        ? `${dict.todayTabDone} (${soloDoneItems.length})`
                        : `${dict.todayTabUpcoming} (${soloUpcomingItems.length})`
                      : statusFilter !== 'all'
                      ? dict.filterStatusAll
                      : `${dict.todayFilterAll} (${scheduled.length})`}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : viewMode === 'stack' ? (
            <View>
              <SwipeableHabitDeck
                items={stackOrdered as StackHabitItem[]}
                isToday={isToday}
                isFuture={isFuture}
                isPast={isPast}
                nowStr={nowStr}
                theme={theme}
                language={lang}
                getHabitStreak={getHabitStreak}
                getPodBadgeText={(habit) => {
                  const lp = findLinkedPod(habit);
                  if (!lp) return undefined;
                  const c = lp.members.filter(
                    (m) => m.todayStatus === 'done' || m.todayStatus === 'rest'
                  ).length;
                  return `${c}/${lp.members.length}`;
                }}
                onPressPodBadge={(habit) => {
                  const lp = findLinkedPod(habit);
                  if (lp && onOpenPodDetail) onOpenPodDetail(lp.id);
                }}
                onToggleCheckin={(item) =>
                  item.slot
                    ? changeHabitSlot(item.habit.id, item.slot.time, 'toggle')
                    : toggleCheckin(item.habit.id)
                }
                onIncrement={(item) =>
                  item.slot
                    ? changeHabitSlot(item.habit.id, item.slot.time, 1)
                    : incrementHabit(item.habit.id, 1)
                }
                onOpenDetail={onOpenHabitDetail}
                onOpenQuickActions={onOpenQuickActions}
                onStartFocus={onStartFocus}
              />
              {!isPast && (!isSoloFolderMode || soloTab === 'upcoming') && (
                <Pressable
                  onPress={onOpenCreateHabit}
                  style={({ pressed }) => [
                    styles.stackAddBtn,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Plus size={14} color={theme.textSecondary} strokeWidth={2.5} />
                  <Text style={[styles.addSlotText, { color: theme.textSecondary }]}>
                    {dict.addHabitSlot}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
              <>
                {visibleOrdered.map((item) => {
                  const { habit, log, slot, period, unassigned, itemIsDone } = item;
                  const rowKey = `${habit.id}:${slot?.time ?? 'daily'}`;
                  const pendingDone = exitingRows[rowKey];
                  const isExiting = pendingDone !== undefined;
                  const isDone = isExiting ? pendingDone : itemIsDone;
                  const isSkipped = !isFuture && log.skipped;
                  const lockedUntil = isToday ? getHabitLockedUntil(habit, nowStr, slot?.time) : null;
                  const isNextUp =
                    isToday && !isDone && !isSkipped && !lockedUntil && !firstPendingFound;
                  if (isNextUp) firstPendingFound = true;

                  const showNowBefore =
                    isToday &&
                    !nowMarkerInserted &&
                    !!lockedUntil;
                  if (showNowBefore) nowMarkerInserted = true;

                  const showPeriodHeader = period !== lastPeriod;
                  if (showPeriodHeader) lastPeriod = period;

                  const linkedPod = findLinkedPod(habit);
                  const podDoneCount = linkedPod
                    ? linkedPod.members.filter(
                        (m) => m.todayStatus === 'done' || m.todayStatus === 'rest'
                      ).length
                    : 0;
                  const podBadgeText = linkedPod
                    ? `${podDoneCount}/${linkedPod.members.length}`
                    : undefined;

                  return (
                    <React.Fragment key={`${habit.id}:${slot?.time ?? 'daily'}`}>
                      {showNowBefore && (
                        <View style={[styles.nowRow, compact && styles.compactTimelineIndent]}>
                          <Text
                            style={[
                              styles.nowTimeLabel,
                              compact && styles.compactTimeLabel,
                              { color: theme.amber },
                            ]}
                          >
                            {nowStr}
                          </Text>
                          <View
                            style={[
                              styles.nowDashedTrack,
                              compact && styles.compactTrackLeft,
                              { borderColor: theme.lineMuted },
                            ]}
                          />
                          <View
                            style={[
                              styles.nowDot,
                              compact && styles.compactNowDot,
                              { backgroundColor: theme.amber },
                            ]}
                          />
                          <View
                            style={[
                              BADGE_XS,
                              { backgroundColor: theme.amberSoft },
                            ]}
                          >
                            <Text style={[BADGE_XS_TEXT, styles.nowText, { color: theme.amber }]}>
                              {dict.nowLabel}
                            </Text>
                          </View>
                          <View
                            style={[styles.nowLine, { backgroundColor: theme.amberSoft }]}
                          />
                        </View>
                      )}

                      {showPeriodHeader && (
                        <AnimatedPeriodRow
                          label={getTimeOfDayLabel(lang, period).toUpperCase()}
                          filled={isDone}
                          compact={compact}
                          theme={theme}
                        />
                      )}

                      <TimelineHabitRow
                        habit={habit}
                        log={log}
                        slot={slot}
                        lockedUntil={lockedUntil}
                        slotHasUnassignedProgress={unassigned}
                        isDone={isDone}
                        isSkipped={isSkipped}
                        isNextUp={isNextUp}
                        isFuture={isFuture}
                        isPast={isPast}
                        exiting={isExiting}
                        streak={slot ? 0 : getHabitStreak(habit)}
                        podBadgeText={podBadgeText}
                        onPressPodBadge={
                          linkedPod && onOpenPodDetail
                            ? () => onOpenPodDetail(linkedPod.id)
                            : undefined
                        }
                        theme={theme}
                        language={lang}
                        onPressCard={() => onOpenHabitDetail(habit.id)}
                        onToggleCheckin={() => runTimelineRowAction(item, 'toggle')}
                        onIncrement={() => runTimelineRowAction(item, 'increment')}
                        onToggleSkip={() => toggleSkipHabit(habit.id)}
                        onOpenOptions={() => onOpenQuickActions(habit, slot)}
                      />
                    </React.Fragment>
                  );
                })}

                {isToday && !nowMarkerInserted && (!isSoloFolderMode || soloTab === 'upcoming') && (
                  <View style={[styles.nowRow, compact && styles.compactTimelineIndent]}>
                    <Text
                      style={[
                        styles.nowTimeLabel,
                        compact && styles.compactTimeLabel,
                        { color: theme.amber },
                      ]}
                    >
                      {nowStr}
                    </Text>
                    <View
                      style={[
                        styles.nowDashedTrack,
                        compact && styles.compactTrackLeft,
                        { borderColor: theme.lineMuted },
                      ]}
                    />
                    <View
                      style={[
                        styles.nowDot,
                        compact && styles.compactNowDot,
                        { backgroundColor: theme.amber },
                      ]}
                    />
                    <View
                      style={[BADGE_XS, { backgroundColor: theme.amberSoft }]}
                    >
                      <Text style={[BADGE_XS_TEXT, styles.nowText, { color: theme.amber }]}>
                        {dict.nowLabel}
                      </Text>
                    </View>
                    <View
                      style={[styles.nowLine, { backgroundColor: theme.amberSoft }]}
                    />
                  </View>
                )}

                {/* Add habit slot at bottom of timeline (shown on Today & Future) */}
                {!isPast && (!isSoloFolderMode || soloTab === 'upcoming') && (
                  <View style={[styles.addSlotRow, compact && styles.compactTimelineIndent]}>
                    <View
                      style={[
                        styles.addSlotTrack,
                        compact && styles.compactTrackLeft,
                        { borderColor: theme.lineMuted },
                      ]}
                    />
                    <Pressable
                      onPress={onOpenCreateHabit}
                      style={[
                        styles.addSlotNode,
                        compact && styles.compactAddSlotNode,
                        { backgroundColor: theme.ink },
                      ]}
                    >
                      <Plus size={12} color={theme.card} strokeWidth={3} />
                    </Pressable>
                    <Pressable
                      onPress={onOpenCreateHabit}
                      style={({ pressed }) => [
                        styles.addSlotBtn,
                        {
                          backgroundColor: theme.surfaceSubtle,
                          opacity: pressed ? 0.72 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.addSlotText, { color: theme.textSecondary }]}
                      >
                        + {dict.addHabitSlot}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </>
          )}
          </AnimatedFilterStage>
        </FolderTabsSheet>
      )}

      <WeeklyStoryModal visible={storyOpen} onClose={() => setStoryOpen(false)} />
      <RitualFlowModal
        visible={ritualOpen}
        items={ritualQueue}
        onClose={() => setRitualOpen(false)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
    gap: 16,
  },
  summaryCard: {
    borderRadius: RADII.hero,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  carouselSlide: {
    justifyContent: 'center',
    minHeight: 84,
  },
  focusWidgetBtn: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusLockTime: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  weeklyWidgetWrap: {
    gap: 10,
    minHeight: 84,
    justifyContent: 'space-between',
  },
  weeklyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weeklyMetaPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  weeklyMetaText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  weeklyMetaSub: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  weeklyBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    height: 54,
  },
  weeklyDayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  weeklyBarTrack: {
    width: 14,
    height: 36,
    borderRadius: 7,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  weeklyBarFill: {
    width: '100%',
    borderRadius: 7,
  },
  weeklyDayLabel: {
    fontSize: 10,
  },
  carouselDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  carouselDot: {
    height: 6,
    borderRadius: 3,
  },
  summaryBubbleTop: {
    position: 'absolute',
    top: -58,
    right: -46,
    width: 176,
    height: 176,
    borderRadius: 88,
    opacity: 0.45,
  },
  summaryBubbleBottom: {
    position: 'absolute',
    bottom: -64,
    left: -48,
    width: 156,
    height: 156,
    borderRadius: 78,
    opacity: 0.28,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  summaryLeft: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateLabel: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    textTransform: 'capitalize',
  },
  headline: {
    fontFamily: FONTS.bold,
    fontSize: 19,
    letterSpacing: -0.3,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 2,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  streakText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  restText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  previewNote: {
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  ringWrap: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCount: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
  },
  ringPctSub: {
    fontFamily: FONTS.semiBold,
    fontSize: 10.5,
    lineHeight: 13,
    fontVariant: ['tabular-nums'],
  },
  upcomingCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 6,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 30,
    paddingHorizontal: 12,
    borderRadius: RADII.pill,
  },
  filterChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  sectionCount: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  sheetToolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sheetToolbarLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  statusFilterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
    flexWrap: 'wrap',
  },
  statusChip: {
    paddingHorizontal: 9,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusChipText: {
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  viewModeSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: 999,
    gap: 2,
    flexShrink: 0,
    position: 'relative',
  },
  viewModeSlider: {
    position: 'absolute',
    top: 3,
    left: 3,
    width: 28,
    height: 28,
    borderRadius: 14,
    zIndex: 1,
  },
  viewModeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackAddBtn: {
    marginTop: 8,
    paddingVertical: 12,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  sheetEmptyInner: {
    paddingVertical: 22,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  periodRow: {
    position: 'relative',
    paddingLeft: 52,
    paddingTop: 6,
    paddingBottom: 6,
  },
  compactTimelineIndent: {
    paddingLeft: 46,
  },
  periodMintTrack: {
    position: 'absolute',
    left: 41,
    top: 0,
    bottom: 0,
    width: 2,
    overflow: 'hidden',
  },
  compactTrackLeft: {
    left: 36,
  },
  periodMintFill: {
    width: 2,
    borderRadius: 1,
  },
  periodLabel: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  nowRow: {
    position: 'relative',
    paddingLeft: 52,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nowTimeLabel: {
    position: 'absolute',
    left: 0,
    width: 34,
    textAlign: 'right',
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  compactTimeLabel: {
    width: 30,
    fontSize: 10,
  },
  nowDashedTrack: {
    position: 'absolute',
    left: 41,
    top: 0,
    bottom: 0,
    width: 2,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
  },
  nowDot: {
    position: 'absolute',
    left: 37,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  compactNowDot: {
    left: 32,
  },
  nowText: {
    fontVariant: ['tabular-nums'],
  },
  nowLine: {
    flex: 1,
    height: 1.5,
  },
  addSlotRow: {
    position: 'relative',
    paddingLeft: 52,
    paddingTop: 4,
  },
  addSlotTrack: {
    position: 'absolute',
    left: 41,
    top: 0,
    height: 24,
    width: 2,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
  },
  addSlotNode: {
    position: 'absolute',
    left: 32,
    top: 14,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactAddSlotNode: {
    left: 27,
  },
  addSlotBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addSlotText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
  },
  emptyCard: {
    borderRadius: RADII.card,
    padding: 32,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
  },
  emptySub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyActions: {
    marginTop: 12,
    width: '100%',
    gap: 8,
  },
  emptyPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: RADII.pill,
  },
  emptyPrimaryText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  emptySecondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: RADII.pill,
  },
  emptySecondaryText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  shieldBannerCard: {
    marginHorizontal: 16,
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 13,
    gap: 10,
  },
  shieldBannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  shieldBannerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldBannerTitle: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
  shieldBannerSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 1,
  },
  shieldBannerBtn: {
    height: 38,
    borderRadius: RADII.pill,
    backgroundColor: '#0EA5E9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  shieldBannerBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  ritualLaunchPill: {
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  ritualLaunchText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
  },
  quoteHeadline: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  quoteBadgeBtn: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});

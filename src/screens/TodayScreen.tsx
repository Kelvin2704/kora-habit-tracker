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
import { Calendar as CalendarIcon, Layers, List, Plus, Users } from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getGlassCardStyle,
  getPebbleShadowStyle,
  RADII,
  ThemePalette,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict, getTimeOfDayLabel } from '../i18n/translations';
import {
  formatShortDate,
  getTodayKey,
  isFutureDate,
  isPastDate,
  parseDateKey,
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
import { StackHabitItem, SwipeableHabitDeck } from '../components/SwipeableHabitDeck';
import { TimelineHabitRow } from '../components/TimelineHabitRow';

interface TodayScreenProps {
  onOpenHabitDetail: (habitId: string) => void;
  onOpenCreateHabit: () => void;
  onOpenQuickActions: (habit: Habit, slot?: HabitSlot) => void;
  onOpenHabitsLibrary?: () => void;
  onOpenPodDetail?: (podId: string) => void;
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
  const viewSliderX = useRef(new Animated.Value(30)).current;
  const viewSlideX = useRef(new Animated.Value(0)).current;
  const viewOpacity = useRef(new Animated.Value(1)).current;
  const prevViewModeRef = useRef<'timeline' | 'stack'>('stack');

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
      log: { value: getSlotValue(log, slot), skipped: false },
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

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Borderless Summary Hero Card with Animated Progress Ring */}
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
        <View style={styles.summaryTopRow}>
          <View style={styles.summaryLeft}>
            <Text style={[styles.dateLabel, { color: isToday ? theme.brand : theme.textSecondary }]}>
              {isToday ? `${dict.todayBadge} · ${dateLabel}` : dateLabel}
            </Text>

            <Text style={[styles.headline, { color: theme.textPrimary }]}>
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

      {/* Navigable Calendar Strip + Expandable Month */}
      <CalendarHeader />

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
                {visibleOrdered.map(({ habit, log, slot, period, unassigned, itemIsDone }) => {
                  const isDone = itemIsDone;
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
                        onToggleCheckin={() => slot
                          ? changeHabitSlot(habit.id, slot.time, 'toggle')
                          : toggleCheckin(habit.id, 'timeline')}
                        onIncrement={() => slot
                          ? changeHabitSlot(habit.id, slot.time, 1)
                          : incrementHabit(habit.id, 1)}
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
    padding: 18,
    overflow: 'hidden',
    position: 'relative',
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
    gap: 6,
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
});

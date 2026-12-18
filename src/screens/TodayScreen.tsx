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
import { Calendar as CalendarIcon, Plus, Users } from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getGlassCardStyle,
  getOutlinedBrandStyle,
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
import { TimelineHabitRow } from '../components/TimelineHabitRow';
import { MiniFlame } from '../components/KoraLogo';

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
  const selectedDate = parseDateKey(selectedDateKey);
  const isToday = selectedDateKey === getTodayKey();
  const isFuture = isFutureDate(selectedDateKey);
  const isPast = isPastDate(selectedDateKey);
  const dateLabel = formatShortDate(selectedDate, lang);
  const stats = getDayStats(selectedDateKey);
  const streak = getOverallStreak();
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
      {/* Summary Header Card with Animated Progress Ring & Overview Progress Line */}
      <View
        style={[
          styles.summaryCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        <View style={styles.summaryTopRow}>
          <View style={styles.summaryLeft}>
            <Text style={[styles.dateLabel, { color: isToday ? theme.brand : theme.textSecondary }]}>
              {isToday ? `${dict.todayBadge} · ${dateLabel}` : dateLabel}
            </Text>

            <Text style={[styles.headline, { color: theme.textPrimary }]}>
              {headerHeadline}
            </Text>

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
                <>
                  <View style={styles.streakPill}>
                    <MiniFlame size={15} color={theme.amber} />
                    <Text style={[styles.streakText, { color: theme.amber }]}>
                      {dict.dayStreak(streak)}
                    </Text>
                  </View>
                  {stats.skipped > 0 && (
                    <Text style={[styles.restText, { color: theme.textSecondary }]}>
                      {dict.restCount(stats.skipped)}
                    </Text>
                  )}
                </>
              )}
            </View>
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

      {/* Personal vs Group Filter (shown when user has at least 1 Micro-Pod) */}
      {myPods.length > 0 && scheduled.length > 0 && (
        <View style={styles.filterRow}>
          {(
            [
              { key: 'all', label: `${dict.todayFilterAll} (${scheduled.length})` },
              { key: 'personal', label: `${dict.todayFilterPersonal} (${personalCount})` },
              { key: 'pod', label: `${dict.todayFilterPod} (${podCount})`, icon: true },
            ] as const
          ).map((chip) => {
            const active = activeFilter === chip.key;
            return (
              <Pressable
                key={chip.key}
                onPress={() => setTodayFilter(chip.key)}
                style={({ pressed }) => [
                  styles.filterChip,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  active
                    ? getOutlinedBrandStyle(theme)
                    : {
                        backgroundColor: theme.surfaceSubtle,
                        borderWidth: 1,
                        borderColor: 'transparent',
                      },
                  { opacity: pressed ? 0.78 : 1 },
                ]}
              >
                {'icon' in chip && chip.icon && (
                  <Users
                    size={12}
                    color={active ? theme.brand : theme.textSecondary}
                    strokeWidth={2.2}
                  />
                )}
                <Text
                  style={[
                    styles.filterChipText,
                    { color: active ? theme.brand : theme.textSecondary },
                  ]}
                >
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Vertical Progress Line Timeline */}
      {scheduled.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.card },
            !theme.isDark && !theme.isGlass && styles.cardShadow,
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
                  getOutlinedBrandStyle(theme),
                  { opacity: pressed ? 0.78 : 1 },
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
      ) : filteredScheduled.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.card },
            !theme.isDark && !theme.isGlass && styles.cardShadow,
            glassCard,
          ]}
        >
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
            {activeFilter === 'pod' ? dict.todayFilterPod : dict.todayFilterPersonal}
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            {dict.noHabitsPastSub}
          </Text>
          <View style={styles.emptyActions}>
            <Pressable
              onPress={() => setTodayFilter('all')}
              style={({ pressed }) => [
                styles.emptySecondaryBtn,
                WEB_EASE_TRANSITION,
                getOutlinedBrandStyle(theme),
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                { opacity: pressed ? 0.78 : 1 },
              ]}
            >
              <Text style={[styles.emptySecondaryText, { color: theme.brand }]}>
                {dict.todayFilterAll} ({scheduled.length})
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              {isFuture ? dict.plannedSchedule : dict.dailyTimeline}
            </Text>
            <Text style={[styles.sectionCount, { color: theme.textSecondary }]}>
              {isFuture
                ? dict.plannedCount(filteredScheduled.length)
                : `${stats.completed}/${stats.activeTotal}`}
            </Text>
          </View>

          {ordered.map(({ habit, log, slot, period, unassigned }) => {
            const isDone = !isFuture && (slot ? log.value >= slot.target : isHabitCompleted(habit, log));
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

          {isToday && !nowMarkerInserted && (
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
          {!isPast && (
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
                  { backgroundColor: theme.textPrimary },
                ]}
              >
                <Plus size={12} color={theme.card} strokeWidth={3} />
              </Pressable>
              <Pressable
                onPress={onOpenCreateHabit}
                style={({ pressed }) => [
                  styles.addSlotBtn,
                  {
                    borderColor: theme.lineMuted,
                    opacity: pressed ? 0.7 : 1,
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
        </View>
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
    borderRadius: RADII.card,
    padding: 16,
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
  periodRow: {
    position: 'relative',
    paddingLeft: 84,
    paddingTop: 8,
    paddingBottom: 6,
  },
  compactTimelineIndent: {
    paddingLeft: 76,
  },
  periodMintTrack: {
    position: 'absolute',
    left: 59,
    top: 0,
    bottom: 0,
    width: 2,
    overflow: 'hidden',
  },
  compactTrackLeft: {
    left: 53,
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
    paddingLeft: 84,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nowTimeLabel: {
    position: 'absolute',
    left: 0,
    width: 38,
    textAlign: 'right',
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  compactTimeLabel: {
    width: 34,
    fontSize: 10.5,
  },
  nowDashedTrack: {
    position: 'absolute',
    left: 59,
    top: 0,
    bottom: 0,
    width: 2,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
  },
  nowDot: {
    position: 'absolute',
    left: 55,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  compactNowDot: {
    left: 49,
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
    paddingLeft: 84,
    paddingTop: 4,
  },
  addSlotTrack: {
    position: 'absolute',
    left: 59,
    top: 0,
    height: 24,
    width: 2,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
  },
  addSlotNode: {
    position: 'absolute',
    left: 50,
    top: 14,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactAddSlotNode: {
    left: 44,
  },
  addSlotBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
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
    borderRadius: 12,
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
    borderRadius: 12,
  },
  emptySecondaryText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
});

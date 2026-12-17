import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Calendar as CalendarIcon, Plus } from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import { FONTS, getGlassCardStyle, RADII, ThemePalette } from '../theme/tokens';
import { getDict, getTimeOfDayLabel } from '../i18n/translations';
import {
  formatShortDate,
  getTodayKey,
  isFutureDate,
  isPastDate,
  parseDateKey,
} from '../utils/dates';
import { Habit, HabitLog, TimeOfDay } from '../types/habit';
import { getHabitLockedUntil, getHabitSlots, getSlotValue, getUnassignedProgress, HabitSlot, parseHHMM } from '../utils/schedule';
import { CalendarHeader } from '../components/CalendarHeader';
import { TimelineHabitRow } from '../components/TimelineHabitRow';
import { MiniFlame } from '../components/KoraLogo';

interface TodayScreenProps {
  onOpenHabitDetail: (habitId: string) => void;
  onOpenCreateHabit: () => void;
  onOpenQuickActions: (habit: Habit, slot?: HabitSlot) => void;
  onOpenHabitsLibrary?: () => void;
}

function getSlotPeriod(time: string): TimeOfDay {
  return time < '12:00' ? 'Morning' : time < '18:00' ? 'Afternoon' : 'Evening';
}

const AnimatedProgressRing: React.FC<{
  pct: number;
  theme: ThemePalette;
}> = ({ pct, theme }) => {
  const radius = 30;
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
      <Svg width={76} height={76} viewBox="0 0 76 76">
        <Circle
          cx={38}
          cy={38}
          r={radius}
          fill="none"
          stroke={theme.surfaceSubtle}
          strokeWidth={6.5}
        />
        <Circle
          cx={38}
          cy={38}
          r={radius}
          fill="none"
          stroke={displayPct === 100 ? theme.mint : theme.brand}
          strokeWidth={6.5}
          strokeLinecap="round"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={dashOffset}
          rotation={-90}
          origin="38, 38"
        />
      </Svg>
      <Text style={[styles.ringPct, { color: theme.textPrimary }]}>
        {displayPct}%
      </Text>
    </Animated.View>
  );
};

const AnimatedPeriodRow: React.FC<{
  label: string;
  filled: boolean;
  theme: ThemePalette;
}> = ({ label, filled, theme }) => {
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
    <View style={styles.periodRow}>
      <View style={[styles.nowDashedTrack, { borderColor: theme.lineMuted }]} />
      <View style={styles.periodMintTrack} pointerEvents="none">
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
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);
  const selectedDate = parseDateKey(selectedDateKey);
  const isToday = selectedDateKey === getTodayKey();
  const isFuture = isFutureDate(selectedDateKey);
  const isPast = isPastDate(selectedDateKey);
  const dateLabel = formatShortDate(selectedDate, lang);
  const stats = getDayStats(selectedDateKey);
  const streak = getOverallStreak();
  const scheduled = getScheduledHabitsForDate(selectedDateKey);

  // Animated overview progress line inside the top summary card
  const overviewBarAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(overviewBarAnim, {
      toValue: isFuture ? 0 : stats.pct,
      duration: 560,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [stats.pct, isFuture, overviewBarAnim]);

  const ordered = scheduled.flatMap<{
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
      return [{ habit, log, period: habit.timeOfDay, time: habit.time || '08:00' }];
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
    Number(a.period !== 'Anytime') - Number(b.period !== 'Anytime') ||
    parseHHMM(a.time, 480) - parseHHMM(b.time, 480)
  );

  let lastPeriod: TimeOfDay | null = null;
  let nowMarkerInserted = false;
  let firstPendingFound = false;

  const headerBadgeText = isToday
    ? dict.todayBadge
    : isFuture
    ? dict.upcomingBadge
    : dict.historyBadge;

  const headerHeadline = isFuture
    ? dict.habitsPlanned(scheduled.length)
    : scheduled.length === 0
    ? isPast
      ? dict.noHabitsPastTitle
      : dict.readyToStart
    : stats.pct === 100
    ? dict.allDone
    : dict.completedOf(stats.completed, stats.activeTotal);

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
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.badgePill,
                  {
                    backgroundColor:
                      isFuture || isPast ? theme.surfaceSubtle : theme.brandLight,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color:
                        isFuture || isPast ? theme.textSecondary : theme.brand,
                    },
                  ]}
                >
                  {headerBadgeText}
                </Text>
              </View>
              <Text style={[styles.dateLabel, { color: theme.textSecondary }]}>
                {dateLabel}
              </Text>
            </View>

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
            <AnimatedProgressRing pct={stats.pct} theme={theme} />
          )}
        </View>

        {/* Smooth Overview Progress Line */}
        {!isFuture && scheduled.length > 0 && (
          <View
            style={[
              styles.overviewTrack,
              { backgroundColor: theme.surfaceSubtle },
            ]}
          >
            <Animated.View
              style={[
                styles.overviewFill,
                {
                  backgroundColor: stats.pct === 100 ? theme.mint : theme.brand,
                  width: overviewBarAnim.interpolate({
                    inputRange: [0, 100],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
        )}
      </View>

      {/* Navigable Calendar Strip + Expandable Month */}
      <CalendarHeader />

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
        <View>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              {isFuture ? dict.plannedSchedule : dict.dailyTimeline}
            </Text>
            <Text style={[styles.sectionCount, { color: theme.textSecondary }]}>
              {isFuture
                ? dict.plannedCount(scheduled.length)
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

            return (
              <React.Fragment key={`${habit.id}:${slot?.time ?? 'daily'}`}>
                {showNowBefore && (
                  <View style={styles.nowRow}>
                    <View
                      style={[
                        styles.nowDashedTrack,
                        { borderColor: theme.lineMuted },
                      ]}
                    />
                    <View
                      style={[styles.nowDot, { backgroundColor: theme.amber }]}
                    />
                    <View
                      style={[
                        styles.nowBadge,
                        { backgroundColor: theme.amberSoft },
                      ]}
                    >
                      <Text style={[styles.nowText, { color: theme.amber }]}>
                        {nowStr} · {dict.nowLabel}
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
            <View style={styles.nowRow}>
              <View
                style={[styles.nowDashedTrack, { borderColor: theme.lineMuted }]}
              />
              <View style={[styles.nowDot, { backgroundColor: theme.amber }]} />
              <View
                style={[styles.nowBadge, { backgroundColor: theme.amberSoft }]}
              >
                <Text style={[styles.nowText, { color: theme.amber }]}>
                  {nowStr} · {dict.nowLabel}
                </Text>
              </View>
              <View
                style={[styles.nowLine, { backgroundColor: theme.amberSoft }]}
              />
            </View>
          )}

          {/* Add habit slot at bottom of timeline (shown on Today & Future) */}
          {!isPast && (
            <View style={styles.addSlotRow}>
              <View
                style={[styles.addSlotTrack, { borderColor: theme.lineMuted }]}
              />
              <Pressable
                onPress={onOpenCreateHabit}
                style={[
                  styles.addSlotNode,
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
    paddingHorizontal: 20,
    paddingBottom: 120,
    gap: 20,
  },
  summaryCard: {
    borderRadius: RADII.card,
    padding: 20,
    gap: 14,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  overviewTrack: {
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  overviewFill: {
    height: '100%',
    borderRadius: 999,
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
  badgePill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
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
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringPct: {
    position: 'absolute',
    fontFamily: FONTS.bold,
    fontSize: 15,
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
    paddingLeft: 36,
    paddingTop: 8,
    paddingBottom: 6,
  },
  periodMintTrack: {
    position: 'absolute',
    left: 13,
    top: 0,
    bottom: 0,
    width: 2,
    overflow: 'hidden',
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
    paddingLeft: 36,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nowDashedTrack: {
    position: 'absolute',
    left: 13,
    top: 0,
    bottom: 0,
    width: 2,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
  },
  nowDot: {
    position: 'absolute',
    left: 9,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  nowBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  nowText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  nowLine: {
    flex: 1,
    height: 1.5,
  },
  addSlotRow: {
    position: 'relative',
    paddingLeft: 36,
    paddingTop: 4,
  },
  addSlotTrack: {
    position: 'absolute',
    left: 13,
    top: 0,
    height: 24,
    width: 2,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
  },
  addSlotNode: {
    position: 'absolute',
    left: 4,
    top: 14,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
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

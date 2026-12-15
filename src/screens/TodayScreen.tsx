import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Calendar as CalendarIcon, Plus } from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import { FONTS, RADII } from '../theme/tokens';
import { getDict, getTimeOfDayLabel } from '../i18n/translations';
import {
  formatShortDate,
  getNowTimeStr,
  getTodayKey,
  isFutureDate,
  parseDateKey,
} from '../utils/dates';
import { Habit, TimeOfDay } from '../types/habit';
import { CalendarHeader } from '../components/CalendarHeader';
import { TimelineHabitRow } from '../components/TimelineHabitRow';
import { MiniFlame } from '../components/KoraLogo';

interface TodayScreenProps {
  onOpenHabitDetail: (habitId: string) => void;
  onOpenCreateHabit: () => void;
  onOpenQuickActions: (habit: Habit) => void;
  onOpenHabitsLibrary?: () => void;
}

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
    getScheduledHabitsForDate,
    getLog,
    isHabitCompleted,
    getDayStats,
    getOverallStreak,
    getHabitStreak,
    toggleCheckin,
    incrementHabit,
    toggleSkipHabit,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const selectedDate = parseDateKey(selectedDateKey);
  const isToday = selectedDateKey === getTodayKey();
  const isFuture = isFutureDate(selectedDateKey);
  const dateLabel = formatShortDate(selectedDate, lang);
  const stats = getDayStats(selectedDateKey);
  const streak = getOverallStreak();
  const scheduled = getScheduledHabitsForDate(selectedDateKey);

  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (stats.pct / 100) * circumference;

  const nowStr = getNowTimeStr();
  const ordered = [
    ...scheduled.filter((h) => h.timeOfDay === 'Anytime'),
    ...scheduled.filter((h) => h.timeOfDay !== 'Anytime'),
  ];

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
    ? dict.readyToStart
    : stats.pct === 100
    ? dict.allDone
    : dict.completedOf(stats.completed, stats.activeTotal);

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Summary Header Card */}
      <View
        style={[
          styles.summaryCard,
          { backgroundColor: theme.card },
          !theme.isDark && styles.cardShadow,
        ]}
      >
        <View style={styles.summaryLeft}>
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.badgePill,
                {
                  backgroundColor: isFuture
                    ? theme.surfaceSubtle
                    : theme.brandLight,
                },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: isFuture ? theme.textSecondary : theme.brand },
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
            <CalendarIcon size={25} color={theme.textSecondary} strokeWidth={1.9} />
          </View>
        ) : (
          <View style={styles.ringWrap}>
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
                stroke={theme.mint}
                strokeWidth={6.5}
                strokeLinecap="round"
                strokeDasharray={`${circumference}`}
                strokeDashoffset={dashOffset}
                rotation={-90}
                origin="38, 38"
              />
            </Svg>
            <Text style={[styles.ringPct, { color: theme.textPrimary }]}>
              {stats.pct}%
            </Text>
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
            !theme.isDark && styles.cardShadow,
          ]}
        >
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
            {dict.noHabits}
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            {dict.noHabitsSub}
          </Text>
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

          {ordered.map((h) => {
            const log = isFuture
              ? { value: 0, skipped: false }
              : getLog(selectedDateKey, h.id);
            const isDone = !isFuture && isHabitCompleted(h, log);
            const isSkipped = !isFuture && log.skipped;
            const isNextUp =
              !isFuture && !isDone && !isSkipped && !firstPendingFound;
            if (isNextUp) firstPendingFound = true;

            const showNowBefore =
              isToday &&
              !nowMarkerInserted &&
              h.timeOfDay !== 'Anytime' &&
              (h.time || '08:00') > nowStr;
            if (showNowBefore) nowMarkerInserted = true;

            const showPeriodHeader = h.timeOfDay !== lastPeriod;
            if (showPeriodHeader) lastPeriod = h.timeOfDay;

            return (
              <React.Fragment key={h.id}>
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
                  <View style={styles.periodRow}>
                    <View
                      style={[
                        styles.nowDashedTrack,
                        { borderColor: theme.lineMuted },
                      ]}
                    />
                    <Text
                      style={[styles.periodLabel, { color: theme.textSecondary }]}
                    >
                      {getTimeOfDayLabel(lang, h.timeOfDay).toUpperCase()}
                    </Text>
                  </View>
                )}

                <TimelineHabitRow
                  habit={h}
                  log={log}
                  isDone={isDone}
                  isSkipped={isSkipped}
                  isNextUp={isNextUp}
                  isFuture={isFuture}
                  streak={getHabitStreak(h)}
                  theme={theme}
                  language={lang}
                  onPressCard={() => onOpenHabitDetail(h.id)}
                  onToggleCheckin={() => toggleCheckin(h.id)}
                  onIncrement={() => incrementHabit(h.id, 1)}
                  onToggleSkip={() => toggleSkipHabit(h.id)}
                  onOpenOptions={() => onOpenQuickActions(h)}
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

          {/* Add habit slot at bottom of timeline */}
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
              <Text style={[styles.addSlotText, { color: theme.textSecondary }]}>
                + {dict.addHabitSlot}
              </Text>
            </Pressable>
          </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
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

import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Award, BellOff, CheckCircle2, Pencil, RotateCcw, Sparkles, Timer, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Habit } from '../types/habit';
import { useKora, useKoraNowTime } from '../store/useKoraStore';
import { FONTS, getBlurBackdropStyle, getGlassCardStyle, getOutlinedBrandStyle, getPastel, RADII } from '../theme/tokens';
import { getDict, getTimeOfDayLabel } from '../i18n/translations';
import {
  addDays,
  getToday,
  getTodayKey,
  getWeekdayLabels,
  isFutureDate,
  isPastDate,
  toDateKey,
} from '../utils/dates';
import { HabitIcon } from './HabitIcon';
import { getHabitLockedUntil, getHabitSlots, getUnassignedProgress } from '../utils/schedule';

interface HabitDetailModalProps {
  habitId: string | null;
  onClose: () => void;
  onEdit: (habitId: string) => void;
  onRequestRest: (habit: Habit) => void;
  onStartFocus?: (habit: Habit) => void;
}

export const HabitDetailModal: React.FC<HabitDetailModalProps> = ({
  habitId,
  onClose,
  onEdit,
  onRequestRest,
  onStartFocus,
}) => {
  const nowTime = useKoraNowTime();
  const {
    state,
    theme,
    selectedDateKey,
    getLog,
    isHabitCompleted,
    getHabitStreak,
    getHabitBestStreak,
    getHabit30DayRate,
    toggleCheckin,
    incrementHabit,
    toggleSkipHabit,
    getAutonomyProgress,
    startAutonomyChallenge,
    graduateHabit,
    reactivateMasteredHabit,
  } = useKora();

  const habit = habitId ? state.habits.find((h) => h.id === habitId) : null;
  if (!habit) return null;

  const lang = state.settings.language;
  const dict = getDict(lang);
  const isFuture = isFutureDate(selectedDateKey);
  const isPast = isPastDate(selectedDateKey);
  const isLocked = isFuture || isPast;
  const log = isFuture ? { value: 0, skipped: false } : getLog(selectedDateKey, habit.id);
  const isDone = !isFuture && isHabitCompleted(habit, log);
  const isSkipped = !isFuture && log.skipped;
  const slots = getHabitSlots(habit);
  const lockedUntil = !isLocked && slots.length === 0 ? getHabitLockedUntil(habit, nowTime) : null;
  const slotTarget = slots.reduce((sum, slot) => sum + slot.target, 0);
  const unassigned = slots.length ? getUnassignedProgress(log, slots) : 0;
  const slotProgress = dict.dailySlotProgress(
    log.value, log.slotGoal ?? slotTarget, habit.type === 'counter' ? habit.unit : undefined
  );

  const pastel = getPastel(habit.color, theme.isDark);
  const curStreak = getHabitStreak(habit);
  const bestStreak = getHabitBestStreak(habit);
  const rate30 = getHabit30DayRate(habit);
  const weekdayLabels = getWeekdayLabels(lang);
  const glassCard = getGlassCardStyle(theme);

  const today = getToday();
  const todayKey = getTodayKey();
  const createdKey = habit.createdAt || state.profile.createdAt || todayKey;

  const firstHistoryDate = addDays(today, -29);
  const leadingBlanks = (firstHistoryDate.getDay() + 6) % 7;
  const flatHistory: ({ key: string; bg: string; scheduled: boolean; isToday: boolean } | null)[] = [];
  for (let i = 0; i < leadingBlanks; i++) flatHistory.push(null);

  for (let idx = 0; idx < 30; idx++) {
    const d = addDays(today, -(29 - idx));
    const key = toDateKey(d);
    const beforeCreated = key < createdKey;
    const scheduled = !beforeCreated && habit.days.includes(d.getDay());
    const l = getLog(key, habit.id);
    let bg = theme.heat[0];
    if (!scheduled) bg = 'transparent';
    else if (l.skipped) bg = theme.amberSoft;
    else if (isHabitCompleted(habit, l)) bg = theme.mint;
    else if (l.value > 0) bg = theme.heat[2];
    flatHistory.push({ key, bg, scheduled, isToday: key === todayKey });
  }
  while (flatHistory.length % 7 !== 0) flatHistory.push(null);

  const historyRows: ({ key: string; bg: string; scheduled: boolean; isToday: boolean } | null)[][] = [];
  for (let i = 0; i < flatHistory.length; i += 7) {
    historyRows.push(flatHistory.slice(i, i + 7));
  }

  const dayNames =
    lang === 'vi'
      ? ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
      : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  const freqText =
    habit.days.length === 7
      ? dict.everyDay
      : habit.days.map((d) => dayNames[d]).join(', ');

  const autonomy = getAutonomyProgress(habit);
  const compounding30Text =
    habit.type === 'counter'
      ? dict.compounding30dReps(habit.target * 30, habit.unit)
      : dict.compounding30dMins((habit.duration || 10) * 30);

  const subText =
    habit.timeOfDay === 'Anytime'
      ? habit.type === 'counter'
        ? `${dict.Anytime} · ${habit.target} ${habit.unit}`
        : dict.Anytime
      : `${getTimeOfDayLabel(lang, habit.timeOfDay)} · ${habit.time || '08:00'} (${habit.duration || 15} ${dict.minUnit})`;

  return (
    <Modal visible={!!habitId} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, getBlurBackdropStyle(theme.isDark)]} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            { backgroundColor: theme.isGlass ? (theme.isDark ? 'rgba(14, 24, 34, 0.88)' : 'rgba(255, 255, 255, 0.86)') : theme.card },
            glassCard,
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: theme.surfaceHover }]} />

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Header */}
            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                <View style={[styles.iconBox, { backgroundColor: pastel.bg }]}>
                  <HabitIcon name={habit.icon} size={24} color={pastel.fg} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={1}
                    style={[styles.title, { color: theme.textPrimary }]}
                  >
                    {habit.name}
                  </Text>
                  <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                    {subText}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={onClose}
                style={[styles.closeBtn, { backgroundColor: theme.surfaceSubtle }]}
              >
                <X size={18} color={theme.textSecondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            {/* Clean inline key metrics with subtle dividers */}
            <View
              style={[
                styles.metricsBar,
                { borderColor: theme.surfaceSubtle },
              ]}
            >
              <View style={styles.metricCol}>
                <Text style={[styles.metricVal, { color: theme.amber }]}>
                  {curStreak}
                </Text>
                <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                  {dict.detailCurrentStreak}
                </Text>
              </View>
              <View style={[styles.metricDiv, { backgroundColor: theme.surfaceSubtle }]} />
              <View style={styles.metricCol}>
                <Text style={[styles.metricVal, { color: theme.brand }]}>
                  {bestStreak}
                </Text>
                <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                  {dict.detailBestStreak}
                </Text>
              </View>
              <View style={[styles.metricDiv, { backgroundColor: theme.surfaceSubtle }]} />
              <View style={styles.metricCol}>
                <Text style={[styles.metricVal, { color: theme.mint }]}>
                  {rate30}%
                </Text>
                <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                  {dict.detail30DayRate}
                </Text>
              </View>
            </View>

            {/* 30-day history with weekday header */}
            <View style={styles.historyBlock}>
              <View style={styles.historyHeader}>
                <Text style={[styles.historyTitle, { color: theme.textPrimary }]}>
                  {dict.detailHistoryTitle}
                </Text>
                <Text style={[styles.historyFreq, { color: theme.textSecondary }]}>
                  {freqText}
                </Text>
              </View>
              <View
                style={[
                  styles.historyGridCard,
                  { backgroundColor: theme.surfaceSubtle },
                ]}
              >
                <View style={styles.historyWeekdayRow}>
                  {weekdayLabels.map((lbl) => (
                    <Text
                      key={lbl}
                      style={[styles.historyWeekday, { color: theme.textSecondary }]}
                    >
                      {lbl}
                    </Text>
                  ))}
                </View>
                <View style={styles.historyRows}>
                  {historyRows.map((row, rIdx) => (
                    <View key={rIdx} style={styles.historyRow}>
                      {row.map((c, cIdx) => {
                        if (!c) {
                          return <View key={`b_${rIdx}_${cIdx}`} style={styles.historyBlank} />;
                        }
                        return (
                          <View
                            key={c.key}
                            style={[
                              styles.historyCell,
                              {
                                backgroundColor: c.bg,
                                borderWidth: c.isToday ? 1.5 : c.scheduled ? 0 : 1,
                                borderStyle: c.isToday ? 'solid' : 'dashed',
                                borderColor: c.isToday ? theme.brand : theme.lineMuted,
                              },
                            ]}
                          />
                        );
                      })}
                    </View>
                  ))}
                </View>
              </View>
            </View>

            {/* Real Impact / Benefit & 30d Compounding */}
            <View
              style={[
                styles.noteCard,
                {
                  backgroundColor: theme.isDark
                    ? 'rgba(16, 185, 129, 0.14)'
                    : 'rgba(16, 185, 129, 0.08)',
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Sparkles size={14} color="#10B981" strokeWidth={2.3} />
                <Text style={[styles.noteLabel, { color: '#10B981', marginBottom: 0 }]}>
                  {dict.benefitCardTitle.toUpperCase()}
                </Text>
              </View>
              <Text style={[styles.noteText, { color: theme.textPrimary, fontFamily: FONTS.semiBold }]}>
                {habit.benefit || dict.atomicIdentityCue}
              </Text>
              <Text style={[styles.compoundingSub, { color: theme.textSecondary }]}>
                {compounding30Text}
              </Text>
            </View>

            {/* Autonomy Challenge / Graduation Section */}
            <View style={[styles.noteCard, { backgroundColor: theme.surfaceSubtle }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {autonomy.stage === 'mastered' ? (
                  <Award size={15} color="#10B981" strokeWidth={2.3} />
                ) : (
                  <BellOff size={15} color={theme.brand} strokeWidth={2.2} />
                )}
                <Text style={[styles.noteLabel, { color: theme.textSecondary, marginBottom: 0 }]}>
                  {(autonomy.stage === 'mastered'
                    ? dict.autonomyMasteredTitle
                    : dict.autonomySectionTitle
                  ).toUpperCase()}
                </Text>
              </View>

              {autonomy.stage === 'building' && (
                <>
                  <Text style={[styles.noteText, { color: theme.textSecondary }]}>
                    {dict.autonomyBuildingDesc}
                  </Text>
                  <Pressable
                    onPress={() => startAutonomyChallenge(habit.id, 7)}
                    style={[styles.autonomyBtn, getOutlinedBrandStyle(theme)]}
                  >
                    <BellOff size={14} color={theme.brand} strokeWidth={2.2} />
                    <Text style={[styles.autonomyBtnText, { color: theme.brand }]}>
                      {dict.autonomyStartBtn}
                    </Text>
                  </Pressable>
                </>
              )}

              {autonomy.stage === 'autonomy' && (
                <>
                  <Text style={[styles.noteText, { color: theme.textPrimary, fontFamily: FONTS.semiBold }]}>
                    {dict.autonomyActiveProgress(autonomy.daysCompleted, autonomy.targetDays)}
                  </Text>
                  <View style={[styles.autonomyTrack, { backgroundColor: theme.card }]}>
                    <View
                      style={[
                        styles.autonomyFill,
                        {
                          backgroundColor: autonomy.readyToGraduate ? '#22C55E' : theme.brand,
                          width: `${Math.min(
                            100,
                            Math.round((autonomy.daysCompleted / Math.max(1, autonomy.targetDays)) * 100)
                          )}%`,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.compoundingSub, { color: theme.textSecondary }]}>
                    {dict.autonomyReadyGraduate}
                  </Text>
                  <Pressable
                    onPress={() => {
                      graduateHabit(habit.id);
                      onClose();
                    }}
                    style={[styles.autonomySolidBtn, { backgroundColor: '#10B981' }]}
                  >
                    <CheckCircle2 size={15} color="#FFFFFF" strokeWidth={2.4} />
                    <Text style={styles.autonomySolidBtnText}>
                      {dict.autonomyGraduateBtn}
                    </Text>
                  </Pressable>
                </>
              )}

              {autonomy.stage === 'mastered' && (
                <>
                  <Text style={[styles.noteText, { color: theme.textSecondary }]}>
                    {dict.autonomyMasteredDesc}
                  </Text>
                  <Pressable
                    onPress={() => {
                      reactivateMasteredHabit(habit.id);
                      onClose();
                    }}
                    style={[styles.autonomyBtn, getOutlinedBrandStyle(theme)]}
                  >
                    <RotateCcw size={14} color={theme.brand} strokeWidth={2.2} />
                    <Text style={[styles.autonomyBtnText, { color: theme.brand }]}>
                      {dict.autonomyReactivateBtn}
                    </Text>
                  </Pressable>
                </>
              )}
            </View>

            {/* Personal Note */}
            <View style={[styles.noteCard, { backgroundColor: theme.creamAccent }]}>
              <Text style={[styles.noteLabel, { color: theme.textSecondary }]}>
                {dict.detailNote.toUpperCase()}
              </Text>
              <Text style={[styles.noteText, { color: theme.textPrimary }]}>
                {habit.note || dict.detailNoNote(state.profile.name)}
              </Text>
            </View>

            {slots.length > 0 && !isSkipped && (
              <View style={[styles.noteCard, { backgroundColor: theme.surfaceSubtle }]}>
                <Text style={[styles.noteLabel, { color: theme.textSecondary }]}>{dict.lblPreviewSlots}</Text>
                {!isFuture && <Text style={[styles.noteText, { color: theme.textPrimary }]}>{slotProgress}</Text>}
                {!isLocked && <Text style={[styles.noteText, { color: theme.textPrimary }]}>{dict.recordSlotsOnTimeline}</Text>}
                {unassigned > 0 && <Text style={[styles.noteText, { color: theme.textSecondary }]}>{dict.unassignedSlotProgress(unassigned)}</Text>}
              </View>
            )}
          </ScrollView>

          {/* Sticky Footer Actions */}
          <View style={[styles.stickyFooter, { borderTopColor: theme.lineMuted }]}>
            {isLocked ? (
              <View style={styles.actionsRow}>
                <View
                  style={[
                    styles.upcomingNotice,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}
                >
                  <Text style={[styles.upcomingText, { color: theme.textSecondary }]}>
                    {isFuture ? dict.detailUpcomingLock : dict.detailPastLock}
                  </Text>
                </View>
                {onStartFocus && !lockedUntil && !isDone && !isSkipped && slots.length === 0 && (
                  <Pressable
                    accessibilityLabel={dict.focusTimerBtn}
                    onPress={() => {
                      onClose();
                      setTimeout(() => onStartFocus(habit), 70);
                    }}
                    style={[
                      styles.iconOnlyBtn,
                      { backgroundColor: theme.brandLight },
                    ]}
                  >
                    <Timer size={18} color={theme.brand} strokeWidth={2.2} />
                  </Pressable>
                )}

                <Pressable
                  onPress={() => {
                    onClose();
                    onEdit(habit.id);
                  }}
                  style={[styles.editPillBtn, getOutlinedBrandStyle(theme)]}
                >
                  <Pencil size={15} color={theme.brand} strokeWidth={2.2} />
                  <Text style={[styles.editPillText, { color: theme.brand }]}>
                    {dict.editHabit}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.actionsRow}>
                {slots.length === 0 && <Pressable
                  disabled={!!lockedUntil}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !!lockedUntil }}
                  onPress={() =>
                    habit.type === 'checkin'
                      ? toggleCheckin(habit.id)
                      : incrementHabit(habit.id, 1)
                  }
                  style={{ flex: 1 }}
                >
                  <LinearGradient
                    colors={lockedUntil ? [theme.surfaceSubtle, theme.surfaceSubtle] : isDone ? [theme.mint, theme.mint] : theme.brandGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.primaryCta}
                  >
                    <Text style={[styles.primaryCtaText, lockedUntil && { color: theme.textSecondary }]}>
                      {lockedUntil ? dict.habitOpensAt(lockedUntil) : habit.type === 'checkin'
                        ? isDone
                          ? dict.detailCompleted
                          : dict.detailMarkDone
                        : isDone
                        ? `${dict.detailCompleted} (${log.value}/${habit.target})`
                        : `${dict.detailPlusOne} (${log.value}/${habit.target} ${habit.unit})`}
                    </Text>
                  </LinearGradient>
                </Pressable>}

                <Pressable
                  onPress={() => {
                    if (isSkipped) {
                      toggleSkipHabit(habit.id);
                    } else {
                      onRequestRest(habit);
                    }
                  }}
                  style={[
                    styles.secondaryBtn,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}
                >
                  <Text
                    style={[
                      styles.secondaryBtnText,
                      { color: isSkipped ? theme.amber : theme.textPrimary },
                    ]}
                  >
                    {isSkipped ? dict.undoRest : dict.restDay}
                  </Text>
                </Pressable>

                {onStartFocus && !lockedUntil && !isDone && !isSkipped && slots.length === 0 && (
                  <Pressable
                    accessibilityLabel={dict.focusTimerBtn}
                    onPress={() => {
                      onClose();
                      setTimeout(() => onStartFocus(habit), 70);
                    }}
                    style={[
                      styles.iconOnlyBtn,
                      { backgroundColor: theme.brandLight },
                    ]}
                  >
                    <Timer size={18} color={theme.brand} strokeWidth={2.2} />
                  </Pressable>
                )}

                <Pressable
                  onPress={() => {
                    onClose();
                    onEdit(habit.id);
                  }}
                  style={[
                    styles.iconOnlyBtn,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}
                >
                  <Pencil size={17} color={theme.textPrimary} strokeWidth={2} />
                </Pressable>
              </View>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 440,
    borderTopLeftRadius: RADII.sheet,
    borderTopRightRadius: RADII.sheet,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 0,
    maxHeight: '88%',
    flexShrink: 1,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 20,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginBottom: 18,
  },
  metricCol: {
    alignItems: 'center',
  },
  metricVal: {
    fontFamily: FONTS.bold,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    marginTop: 2,
  },
  metricDiv: {
    width: 1,
    height: 28,
  },
  historyBlock: {
    marginBottom: 18,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  historyTitle: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  historyFreq: {
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  historyGridCard: {
    padding: 12,
    borderRadius: 16,
    gap: 6,
  },
  historyWeekdayRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 2,
  },
  historyWeekday: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FONTS.bold,
    fontSize: 10,
  },
  historyRows: {
    gap: 6,
  },
  historyRow: {
    flexDirection: 'row',
    gap: 6,
  },
  historyCell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 7,
  },
  historyBlank: {
    flex: 1,
    aspectRatio: 1,
  },
  noteCard: {
    padding: 14,
    borderRadius: 16,
    marginBottom: 20,
  },
  noteLabel: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  noteText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    lineHeight: 19,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  primaryCta: {
    borderRadius: RADII.input,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  secondaryBtn: {
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  secondaryBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
  },
  iconOnlyBtn: {
    width: 48,
    height: 48,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upcomingNotice: {
    flex: 1,
    borderRadius: RADII.input,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  upcomingText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
  },
  editPillBtn: {
    borderRadius: RADII.input,
    height: 48,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editPillText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
  },
  stickyFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingBottom: 20,
    marginTop: 8,
  },
  compoundingSub: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 17,
  },
  autonomyBtn: {
    marginTop: 4,
    height: 40,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  autonomyBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  autonomyTrack: {
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
  autonomyFill: {
    height: '100%',
    borderRadius: 999,
  },
  autonomySolidBtn: {
    marginTop: 4,
    height: 42,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  autonomySolidBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
});

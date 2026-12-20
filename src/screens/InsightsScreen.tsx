import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronLeft, ChevronRight, HeartHandshake, Sparkles } from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import { FONTS, getGlassCardStyle, RADII, ThemePalette, WEB_EASE_TRANSITION } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import {
  addDays,
  getToday,
  getTodayKey,
  getWeekdayLabels,
  toDateKey,
} from '../utils/dates';
import { WeeklyStoryModal } from '../components/WeeklyStoryModal';

interface InsightsScreenProps {
  onOpenHabitDetail: (habitId: string) => void;
  onOpenDayDetail: (dateKey: string) => void;
  onOpenStreakDetail?: () => void;
  onBack?: () => void;
}

interface HeatCell {
  key: string;
  level: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
  beforeTracking: boolean;
}

const AnimatedCapsuleBar: React.FC<{
  rate: number;
  barColor: string;
  label: string;
  delay: number;
  theme: ThemePalette;
  onPress: () => void;
}> = ({ rate, barColor, label, delay, theme, onPress }) => {
  const heightAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(heightAnim, {
      toValue: Math.max(24, rate),
      duration: 540,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [rate, delay, heightAnim]);

  return (
    <Pressable onPress={onPress} style={styles.capsuleCol}>
      <View
        style={[
          styles.capsuleTrack,
          { backgroundColor: theme.surfaceSubtle },
        ]}
      >
        <Animated.View
          style={[
            styles.capsuleFill,
            {
              height: heightAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
              backgroundColor: barColor,
            },
          ]}
        >
          <Text style={styles.capsulePct}>{rate}%</Text>
        </Animated.View>
      </View>
      <Text
        numberOfLines={1}
        style={[styles.capsuleLabel, { color: theme.textSecondary }]}
      >
        {label}
      </Text>
    </Pressable>
  );
};

export const InsightsScreen: React.FC<InsightsScreenProps> = ({
  onOpenHabitDetail,
  onOpenDayDetail,
  onOpenStreakDetail,
  onBack,
}) => {
  const {
    state,
    theme,
    activeHabits,
    getDayStats,
    getOverallStreak,
    getHabit30DayRate,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const today = getToday();
  const todayKey = getTodayKey();
  const streak = getOverallStreak();
  const weekdayLabels = getWeekdayLabels(lang);
  const glassCard = getGlassCardStyle(theme);
  const [storyOpen, setStoryOpen] = useState(false);

  const moodSummary = useMemo(() => {
    const reflections = state.dailyReflections ?? {};
    let energizedDays = 0;
    let energizedPctSum = 0;
    let calmDays = 0;
    let calmPctSum = 0;
    let tiredDays = 0;
    const habitBoost: Record<string, { sum: number; count: number }> = {};

    Object.entries(reflections).forEach(([dateKey, rec]) => {
      const st = getDayStats(dateKey);
      if (rec.mood === 'energized') {
        energizedDays++;
        energizedPctSum += st.pct;
      } else if (rec.mood === 'calm') {
        calmDays++;
        calmPctSum += st.pct;
      } else {
        tiredDays++;
      }
      if (rec.mood === 'energized' || rec.mood === 'calm') {
        const dayLogs = state.logs[dateKey] ?? {};
        Object.entries(dayLogs).forEach(([hId, l]) => {
          if (l.value > 0 && !l.skipped) {
            const cur = habitBoost[hId] ?? { sum: 0, count: 0 };
            habitBoost[hId] = { sum: cur.sum + st.pct, count: cur.count + 1 };
          }
        });
      }
    });

    const totalCount = energizedDays + calmDays + tiredDays;
    const energizedAvg = energizedDays > 0 ? Math.round(energizedPctSum / energizedDays) : 0;
    const calmAvg = calmDays > 0 ? Math.round(calmPctSum / calmDays) : 0;

    let boostHabitName: string | null = null;
    let boostHabitPct = 0;
    Object.entries(habitBoost).forEach(([hId, v]) => {
      const h = activeHabits.find((item) => item.id === hId);
      const avg = Math.round(v.sum / Math.max(1, v.count));
      if (h && avg >= boostHabitPct) {
        boostHabitName = h.name;
        boostHabitPct = avg;
      }
    });

    return {
      totalCount,
      energizedDays,
      calmDays,
      tiredDays,
      energizedAvg,
      calmAvg,
      boostHabitName,
      boostHabitPct,
    };
  }, [state.dailyReflections, state.logs, activeHabits, getDayStats]);

  const earliestCreated = activeHabits.reduce((min, h) => {
    const k = h.createdAt || state.profile.createdAt || todayKey;
    return k < min ? k : min;
  }, state.profile.createdAt || todayKey);

  let totalScheduled = 0;
  let totalCheckins = 0;
  for (let i = 29; i >= 0; i--) {
    const key = toDateKey(addDays(today, -i));
    if (key < earliestCreated) continue;
    const st = getDayStats(key);
    totalScheduled += st.activeTotal;
    totalCheckins += st.completed;
  }
  const completionRate =
    totalScheduled === 0 ? 0 : Math.round((totalCheckins / totalScheduled) * 100);

  let bestHabit = activeHabits[0];
  let bestRate = -1;
  activeHabits.forEach((h) => {
    const r = getHabit30DayRate(h);
    if (r > bestRate) {
      bestRate = r;
      bestHabit = h;
    }
  });
  if (bestRate < 0) bestRate = 0;

  // Build Monday-Sunday aligned 7-column rows for last 30 days
  const firstHeatDate = addDays(today, -29);
  const leadingBlanks = (firstHeatDate.getDay() + 6) % 7; // Mon=0 ... Sun=6
  const flatCells: (HeatCell | null)[] = [];
  for (let i = 0; i < leadingBlanks; i++) flatCells.push(null);

  for (let idx = 0; idx < 30; idx++) {
    const d = addDays(today, -(29 - idx));
    const key = toDateKey(d);
    const st = getDayStats(key);
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (st.completed > 0) {
      if (st.pct > 0 && st.pct < 40) level = 1;
      else if (st.pct >= 40 && st.pct < 70) level = 2;
      else if (st.pct >= 70 && st.pct < 100) level = 3;
      else if (st.pct === 100) level = 4;
    }
    flatCells.push({
      key,
      level,
      isToday: key === todayKey,
      beforeTracking: key < earliestCreated,
    });
  }
  while (flatCells.length % 7 !== 0) flatCells.push(null);

  const heatRows: (HeatCell | null)[][] = [];
  for (let i = 0; i < flatCells.length; i += 7) {
    heatRows.push(flatCells.slice(i, i + 7));
  }

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        {onBack && (
          <Pressable
            onPress={onBack}
            accessibilityLabel={dict.backToAccount}
            style={({ pressed }) => [
              styles.backBtn,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              { opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <ChevronLeft size={16} color={theme.brand} strokeWidth={2.4} />
            <Text style={[styles.backText, { color: theme.brand }]}>
              {dict.backToAccount}
            </Text>
          </Pressable>
        )}
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          {dict.insightsTitle}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {dict.insightsSub}
        </Text>
      </View>

      {/* 2x2 Bento Summary Cards */}
      <View style={styles.bentoGrid}>
        <Pressable
          disabled={!onOpenStreakDetail}
          onPress={onOpenStreakDetail}
          style={({ pressed }) => [
            styles.bentoCard,
            WEB_EASE_TRANSITION,
            {
              backgroundColor: theme.card,
              opacity: pressed && onOpenStreakDetail ? 0.8 : 1,
            },
            !theme.isDark && !theme.isGlass && styles.cardShadow,
            glassCard,
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[styles.bentoLabel, { color: theme.textSecondary }]}>
              {dict.currentStreak}
            </Text>
            {onOpenStreakDetail && (
              <ChevronRight size={14} color={theme.textSecondary} strokeWidth={2.2} />
            )}
          </View>
          <View style={styles.bentoValueRow}>
            <Text style={[styles.bentoBig, { color: theme.amber }]}>{streak}</Text>
            <Text style={[styles.bentoUnit, { color: theme.textSecondary }]}>
              {dict.daysLabel}
            </Text>
          </View>
        </Pressable>

        <View
          style={[
            styles.bentoCard,
            { backgroundColor: theme.card },
            !theme.isDark && !theme.isGlass && styles.cardShadow,
            glassCard,
          ]}
        >
          <Text style={[styles.bentoLabel, { color: theme.textSecondary }]}>
            {dict.completionRate}
          </Text>
          <Text style={[styles.bentoBig, { color: theme.brand }]}>
            {completionRate}%
          </Text>
        </View>

        <View
          style={[
            styles.bentoCard,
            { backgroundColor: theme.card },
            !theme.isDark && !theme.isGlass && styles.cardShadow,
            glassCard,
          ]}
        >
          <Text style={[styles.bentoLabel, { color: theme.textSecondary }]}>
            {dict.totalCheckins}
          </Text>
          <View style={styles.bentoValueRow}>
            <Text style={[styles.bentoBig, { color: theme.textPrimary }]}>
              {totalCheckins}
            </Text>
            <Text style={[styles.bentoUnit, { color: theme.textSecondary }]}>
              30d
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.bentoCard,
            { backgroundColor: theme.card },
            !theme.isDark && !theme.isGlass && styles.cardShadow,
            glassCard,
          ]}
        >
          <Text style={[styles.bentoLabel, { color: theme.textSecondary }]}>
            {dict.bestHabit}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.bestHabitName, { color: theme.textPrimary }]}
          >
            {bestHabit ? bestHabit.name : '—'}
          </Text>
          {bestHabit && (
            <Text style={[styles.bestHabitPct, { color: theme.mint }]}>
              {dict.consistencyPct(bestRate)}
            </Text>
          )}
        </View>
      </View>

      {/* Weekly Story Highlight Launcher */}
      <Pressable
        onPress={() => setStoryOpen(true)}
        style={({ pressed }) => [
          WEB_EASE_TRANSITION,
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
          { opacity: pressed ? 0.88 : 1 },
        ]}
      >
        <LinearGradient
          colors={theme.brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.storyBannerCard}
        >
          <View style={styles.storyBannerIcon}>
            <Sparkles size={19} color="#FFFFFF" strokeWidth={2.3} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.storyBannerTitle}>{dict.weeklyStoryTitle}</Text>
            <Text style={styles.storyBannerSub}>{dict.weeklyStorySub}</Text>
          </View>
          <View style={styles.storyBannerPill}>
            <Text style={styles.storyBannerPillText}>{dict.weeklyStoryBtn}</Text>
            <ChevronRight size={14} color="#FFFFFF" strokeWidth={2.5} />
          </View>
        </LinearGradient>
      </Pressable>

      {/* Mood & Rhythm Reflections Card */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        <View style={styles.moodHeaderRow}>
          <HeartHandshake size={16} color={theme.brand} strokeWidth={2.2} />
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
            {dict.moodInsightTitle}
          </Text>
        </View>
        {moodSummary.totalCount === 0 ? (
          <Text style={[styles.heatSub, { color: theme.textSecondary }]}>
            {dict.moodInsightEmpty}
          </Text>
        ) : (
          <View style={styles.moodStatsBody}>
            <View style={styles.moodCountChipsRow}>
              <View style={[styles.moodCountChip, { backgroundColor: theme.surfaceSubtle }]}>
                <Text style={[styles.moodCountText, { color: theme.textPrimary }]}>
                  ⚡ {dict.moodEnergized}: {moodSummary.energizedDays}
                </Text>
              </View>
              <View style={[styles.moodCountChip, { backgroundColor: theme.surfaceSubtle }]}>
                <Text style={[styles.moodCountText, { color: theme.textPrimary }]}>
                  🌿 {dict.moodCalm}: {moodSummary.calmDays}
                </Text>
              </View>
              <View style={[styles.moodCountChip, { backgroundColor: theme.surfaceSubtle }]}>
                <Text style={[styles.moodCountText, { color: theme.textPrimary }]}>
                  😮‍💨 {dict.moodTired}: {moodSummary.tiredDays}
                </Text>
              </View>
            </View>
            <Text style={[styles.moodInsightCopy, { color: theme.textSecondary }]}>
              {dict.moodInsightAvgLine(
                moodSummary.energizedAvg,
                moodSummary.calmAvg,
                moodSummary.totalCount
              )}
            </Text>
            {moodSummary.boostHabitName && (
              <Text style={[styles.moodBoostCopy, { color: theme.brand }]}>
                {dict.moodInsightBestHabit(
                  moodSummary.boostHabitName,
                  moodSummary.boostHabitPct
                )}
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Capsule Consistency Chart */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
          {dict.habitBreakdown}
        </Text>
        {activeHabits.length === 0 ? (
          <Text style={[styles.heatSub, { color: theme.textSecondary }]}>
            {dict.insightsEmpty}
          </Text>
        ) : (
          <View style={styles.capsuleRow}>
            {activeHabits.slice(0, 5).map((h, idx) => {
              const rate = getHabit30DayRate(h);
              const barColor =
                rate >= 80
                  ? theme.brand
                  : rate >= 65
                  ? theme.mint
                  : theme.textSecondary;
              return (
                <AnimatedCapsuleBar
                  key={h.id}
                  rate={rate}
                  barColor={barColor}
                  label={h.name.split(' ')[0]}
                  delay={idx * 65}
                  theme={theme}
                  onPress={() => onOpenHabitDetail(h.id)}
                />
              );
            })}
          </View>
        )}
      </View>

      {/* 30-Day Monthly Consistency Heatmap with Weekday Header Row */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        <View style={styles.heatHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
              {dict.monthlyHeatmap}
            </Text>
            <Text style={[styles.heatSub, { color: theme.textSecondary }]}>
              {dict.tapSquare}
            </Text>
          </View>
          <View style={styles.legendRow}>
            <Text style={[styles.legendText, { color: theme.textSecondary }]}>
              {dict.less}
            </Text>
            {theme.heat.map((color, idx) => (
              <View
                key={idx}
                style={[styles.legendDot, { backgroundColor: color }]}
              />
            ))}
            <Text style={[styles.legendText, { color: theme.textSecondary }]}>
              {dict.more}
            </Text>
          </View>
        </View>

        {/* Weekday Header Row (T2..CN / MON..SUN) */}
        <View style={styles.heatWeekdayRow}>
          {weekdayLabels.map((lbl) => (
            <Text
              key={lbl}
              style={[styles.heatWeekdayLabel, { color: theme.textSecondary }]}
            >
              {lbl}
            </Text>
          ))}
        </View>

        {/* Calendar-Aligned 7-Column Heatmap Rows */}
        <View style={styles.heatRowsWrap}>
          {heatRows.map((row, rIdx) => (
            <View key={rIdx} style={styles.heatRow}>
              {row.map((c, cIdx) => {
                if (!c) {
                  return <View key={`blank_${rIdx}_${cIdx}`} style={styles.heatBlank} />;
                }
                return (
                  <Pressable
                    key={c.key}
                    onPress={() => onOpenDayDetail(c.key)}
                    style={({ pressed }) => [
                      styles.heatSquare,
                      {
                        backgroundColor: theme.heat[c.level],
                        opacity: c.beforeTracking && c.level === 0 ? 0.45 : 1,
                        borderWidth: c.isToday ? 1.5 : 0,
                        borderColor: c.isToday ? theme.brand : 'transparent',
                        transform: [{ scale: pressed ? 0.9 : 1 }],
                      },
                    ]}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </View>

      <WeeklyStoryModal visible={storyOpen} onClose={() => setStoryOpen(false)} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
    gap: 16,
  },
  header: {
    paddingTop: 4,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
    marginBottom: 4,
  },
  backText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    marginTop: 2,
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  bentoCard: {
    width: '48%',
    flexGrow: 1,
    borderRadius: RADII.card,
    padding: 16,
    gap: 6,
  },
  bentoLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  bentoValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  bentoBig: {
    fontFamily: FONTS.bold,
    fontSize: 26,
    fontVariant: ['tabular-nums'],
  },
  bentoUnit: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  bestHabitName: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    marginTop: 2,
  },
  bestHabitPct: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  sectionCard: {
    borderRadius: RADII.card,
    padding: 18,
    gap: 14,
  },
  cardShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  cardTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
  },
  capsuleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  capsuleCol: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  capsuleTrack: {
    width: '100%',
    maxWidth: 54,
    height: 140,
    borderRadius: 27,
    padding: 4,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  capsuleFill: {
    width: '100%',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },
  capsulePct: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  capsuleLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
  },
  heatHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  heatSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 2,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  legendText: {
    fontFamily: FONTS.medium,
    fontSize: 10,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  heatWeekdayRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  heatWeekdayLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FONTS.bold,
    fontSize: 10,
    letterSpacing: 0.3,
  },
  heatRowsWrap: {
    gap: 8,
  },
  heatRow: {
    flexDirection: 'row',
    gap: 8,
  },
  heatSquare: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 9,
  },
  heatBlank: {
    flex: 1,
    aspectRatio: 1,
  },
  storyBannerCard: {
    borderRadius: RADII.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  storyBannerIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyBannerTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  storyBannerSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: 'rgba(255,255,255,0.86)',
    marginTop: 1,
  },
  storyBannerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  storyBannerPillText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  moodHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moodStatsBody: {
    gap: 8,
  },
  moodCountChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  moodCountChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  moodCountText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  moodInsightCopy: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  moodBoostCopy: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    lineHeight: 18,
  },
});

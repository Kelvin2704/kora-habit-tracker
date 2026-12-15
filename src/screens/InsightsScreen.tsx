import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useKora } from '../store/useKoraStore';
import { FONTS, RADII, ThemePalette } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { addDays, getToday, toDateKey } from '../utils/dates';

interface InsightsScreenProps {
  onOpenHabitDetail: (habitId: string) => void;
  onOpenDayDetail: (dateKey: string) => void;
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
  const streak = getOverallStreak();
  const startKey = state.profile.createdAt || toDateKey(today);

  let totalScheduled = 0;
  let totalCheckins = 0;
  for (let i = 29; i >= 0; i--) {
    const key = toDateKey(addDays(today, -i));
    if (key < startKey) continue;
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

  const heatCells = Array.from({ length: 30 }).map((_, idx) => {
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
    return { key, level };
  });

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          {dict.insightsTitle}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {dict.insightsSub}
        </Text>
      </View>

      {/* 2x2 Bento Summary Cards */}
      <View style={styles.bentoGrid}>
        <View
          style={[
            styles.bentoCard,
            { backgroundColor: theme.card },
            !theme.isDark && styles.cardShadow,
          ]}
        >
          <Text style={[styles.bentoLabel, { color: theme.textSecondary }]}>
            {dict.currentStreak}
          </Text>
          <View style={styles.bentoValueRow}>
            <Text style={[styles.bentoBig, { color: theme.amber }]}>{streak}</Text>
            <Text style={[styles.bentoUnit, { color: theme.textSecondary }]}>
              {dict.daysLabel}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.bentoCard,
            { backgroundColor: theme.card },
            !theme.isDark && styles.cardShadow,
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
            !theme.isDark && styles.cardShadow,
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
            !theme.isDark && styles.cardShadow,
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

      {/* Capsule Consistency Chart */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card },
          !theme.isDark && styles.cardShadow,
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

      {/* 30-Day Monthly Consistency Heatmap */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card },
          !theme.isDark && styles.cardShadow,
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

        <View style={styles.heatGrid}>
          {heatCells.map((c) => (
            <Pressable
              key={c.key}
              onPress={() => onOpenDayDetail(c.key)}
              style={({ pressed }) => [
                styles.heatSquare,
                {
                  backgroundColor: theme.heat[c.level],
                  transform: [{ scale: pressed ? 0.9 : 1 }],
                },
              ]}
            />
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 120,
    gap: 18,
  },
  header: {
    paddingTop: 4,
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
    gap: 16,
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
  heatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  heatSquare: {
    width: '14.2%',
    aspectRatio: 1,
    borderRadius: 8,
  },
});

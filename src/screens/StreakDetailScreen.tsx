import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ChevronLeft, ChevronRight, Flame, Shield, Trophy } from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getDarkRimStyle,
  getGlassCardStyle,
  getPastel,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { addDays, getToday, getTodayKey, toDateKey } from '../utils/dates';
import { StreakFlameGraphic } from '../components/CelebrationGraphics';
import { ConnectedStreakStrip } from '../components/ConnectedStreakStrip';
import { HabitIcon } from '../components/HabitIcon';

interface StreakDetailScreenProps {
  onBack: () => void;
  onOpenHabitDetail: (habitId: string) => void;
  onOpenDayDetail: (dateKey: string) => void;
}

export const StreakDetailScreen: React.FC<StreakDetailScreenProps> = ({
  onBack,
  onOpenHabitDetail,
  onOpenDayDetail,
}) => {
  const {
    state,
    theme,
    activeHabits,
    getDayStats,
    getOverallStreak,
    getBestOverallStreak,
    getHabitStreak,
    getHabitBestStreak,
    streakShields,
    isYesterdayAtRisk,
    protectYesterdayWithShield,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);
  const currentStreak = getOverallStreak();
  const bestStreak = getBestOverallStreak();
  const today = getToday();
  const todayKey = getTodayKey();

  const earliestCreated = activeHabits.reduce((min, h) => {
    const k = h.createdAt || state.profile.createdAt || todayKey;
    return k < min ? k : min;
  }, state.profile.createdAt || todayKey);

  const shieldedSet = new Set(streakShields.protectedDates);
  const last30Days = Array.from({ length: 30 }).map((_, idx) => {
    const d = addDays(today, -(29 - idx));
    const key = toDateKey(d);
    const stats = getDayStats(key);
    const beforeTracking = key < earliestCreated;
    const isShielded = !beforeTracking && shieldedSet.has(key);
    const isFull = !beforeTracking && stats.total > 0 && stats.pct >= 100;
    const isActive = !beforeTracking && stats.total > 0 && stats.pct >= 60 && stats.completed > 0;
    return {
      key,
      dayNum: d.getDate(),
      isToday: key === todayKey,
      beforeTracking,
      isShielded,
      isFull,
      isActive,
      pct: stats.pct,
    };
  });

  const sortedHabitStreaks = [...activeHabits]
    .map((habit) => ({
      habit,
      cur: getHabitStreak(habit),
      best: getHabitBestStreak(habit),
    }))
    .sort((a, b) => b.cur - a.cur || b.best - a.best);

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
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
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          {dict.streakDetailTitle}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {dict.streakDetailSub}
        </Text>
      </View>

      {/* Hero Flame & Connected 7-Day Chain Card (Image 4 Style) */}
      <View
        style={[
          styles.heroCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getDarkRimStyle(theme),
          glassCard,
        ]}
      >
        <StreakFlameGraphic streakCount={currentStreak} size={132} />

        <Text style={[styles.heroHeadline, { color: theme.textPrimary }]}>
          {dict.dayStreak(currentStreak)}
        </Text>
        <Text style={[styles.heroSub, { color: theme.textSecondary }]}>
          {dict.streakKeepAliveCopy}
        </Text>

        <View style={styles.kpiRow}>
          <View style={[styles.kpiBox, { backgroundColor: theme.surfaceSubtle }]}>
            <Flame size={15} color="#FF7A1A" strokeWidth={2.3} />
            <View>
              <Text style={[styles.kpiVal, { color: theme.textPrimary }]}>
                {currentStreak} {dict.daysLabel}
              </Text>
              <Text style={[styles.kpiLbl, { color: theme.textSecondary }]}>
                {dict.streakActiveDaysLabel}
              </Text>
            </View>
          </View>

          <View style={[styles.kpiBox, { backgroundColor: theme.surfaceSubtle }]}>
            <Trophy size={15} color={theme.amber} strokeWidth={2.2} />
            <View>
              <Text style={[styles.kpiVal, { color: theme.textPrimary }]}>
                {bestStreak} {dict.daysLabel}
              </Text>
              <Text style={[styles.kpiLbl, { color: theme.textSecondary }]}>
                {dict.streakBestRecordLabel}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.chainSection}>
          <Text style={[styles.sectionKicker, { color: theme.textSecondary }]}>
            {dict.streak7DayChainTitle.toUpperCase()}
          </Text>
          <ConnectedStreakStrip
            getDayStats={getDayStats}
            language={lang}
            theme={theme}
          />
        </View>
      </View>

      {/* Streak Shield Card */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getDarkRimStyle(theme),
          glassCard,
        ]}
      >
        <View style={styles.shieldHeaderRow}>
          <View style={styles.shieldTitleWrap}>
            <View
              style={[
                styles.shieldIconBox,
                {
                  backgroundColor: theme.isDark
                    ? 'rgba(56, 189, 248, 0.18)'
                    : 'rgba(56, 189, 248, 0.14)',
                },
              ]}
            >
              <Shield size={18} color="#0EA5E9" strokeWidth={2.2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
                {dict.shieldSectionTitle}
              </Text>
              <Text style={[styles.shieldSubText, { color: theme.textSecondary }]}>
                {dict.shieldSectionSub}
              </Text>
            </View>
          </View>
          <View
            style={[
              BADGE_XS,
              {
                backgroundColor:
                  streakShields.count > 0
                    ? 'rgba(14, 165, 233, 0.14)'
                    : theme.surfaceSubtle,
              },
            ]}
          >
            <Text
              style={[
                BADGE_XS_TEXT,
                {
                  color:
                    streakShields.count > 0 ? '#0284C7' : theme.textSecondary,
                },
              ]}
            >
              {dict.shieldPillCount(streakShields.count, streakShields.maxCount)}
            </Text>
          </View>
        </View>

        {isYesterdayAtRisk && (
          <Pressable
            onPress={protectYesterdayWithShield}
            style={({ pressed }) => [
              styles.shieldRescueBtn,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              { opacity: pressed ? 0.84 : 1 },
            ]}
          >
            <Shield size={15} color="#FFFFFF" strokeWidth={2.2} />
            <Text style={styles.shieldRescueBtnText}>{dict.shieldProtectCta}</Text>
          </Pressable>
        )}
      </View>

      {/* 30-Day Streak Activity Map */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getDarkRimStyle(theme),
          glassCard,
        ]}
      >
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          {dict.streak30DayMapTitle}
        </Text>

        <View style={styles.grid30}>
          {last30Days.map((cell) => {
            const bg = cell.beforeTracking
              ? 'transparent'
              : cell.isFull
              ? '#FF6200'
              : cell.isActive
              ? '#FF9E52'
              : cell.isShielded
              ? '#38BDF8'
              : theme.surfaceSubtle;
            const fg =
              cell.isFull || cell.isActive || cell.isShielded
                ? '#FFFFFF'
                : theme.textSecondary;

            return (
              <Pressable
                key={cell.key}
                onPress={() => onOpenDayDetail(cell.key)}
                style={[
                  styles.dayCell,
                  {
                    backgroundColor: bg,
                    borderColor: cell.isToday ? theme.ink : cell.beforeTracking ? theme.lineMuted : 'transparent',
                    borderWidth: cell.isToday ? 1.5 : cell.beforeTracking ? 1 : 0,
                    opacity: cell.beforeTracking ? 0.35 : 1,
                  },
                ]}
              >
                <Text style={[styles.dayCellText, { color: fg }]}>{cell.dayNum}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Per-Habit Streak Breakdown */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getDarkRimStyle(theme),
          glassCard,
        ]}
      >
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          {dict.streakPerHabitTitle}
        </Text>

        {sortedHabitStreaks.length === 0 ? (
          <Text style={[styles.emptyCopy, { color: theme.textSecondary }]}>
            {dict.noHabits}
          </Text>
        ) : (
          <View style={styles.habitList}>
            {sortedHabitStreaks.map(({ habit, cur, best }, idx) => {
              const pastel = getPastel(habit.color, theme.isDark);
              return (
                <React.Fragment key={habit.id}>
                  {idx > 0 && (
                    <View style={[styles.divider, { backgroundColor: theme.lineMuted }]} />
                  )}
                  <Pressable
                    onPress={() => onOpenHabitDetail(habit.id)}
                    style={(statePress) => {
                      const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
                      return [
                        styles.habitRow,
                        WEB_EASE_TRANSITION,
                        Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                        {
                          backgroundColor:
                            statePress.pressed || hovered
                              ? theme.surfaceSubtle
                              : 'transparent',
                        },
                      ];
                    }}
                  >
                    <View style={[styles.habitIconBox, { backgroundColor: pastel.bg }]}>
                      <HabitIcon name={habit.icon} size={17} color={pastel.fg} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        numberOfLines={1}
                        style={[styles.habitName, { color: theme.textPrimary }]}
                      >
                        {habit.name}
                      </Text>
                      <Text style={[styles.habitMeta, { color: theme.textSecondary }]}>
                        {dict.detailBestStreak}: {dict.streakShort(best)}
                      </Text>
                    </View>
                    <View
                      style={[
                        BADGE_XS,
                        {
                          backgroundColor:
                            cur > 0 ? 'rgba(255, 122, 26, 0.14)' : theme.surfaceSubtle,
                          gap: 4,
                        },
                      ]}
                    >
                      <Flame
                        size={12}
                        color={cur > 0 ? '#FF7A1A' : theme.textSecondary}
                        strokeWidth={2.3}
                      />
                      <Text
                        style={[
                          BADGE_XS_TEXT,
                          { color: cur > 0 ? '#EA580C' : theme.textSecondary },
                        ]}
                      >
                        {dict.streakShort(cur)}
                      </Text>
                    </View>
                    <ChevronRight size={16} color={theme.textSecondary} strokeWidth={2.2} />
                  </Pressable>
                </React.Fragment>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
    gap: 14,
  },
  header: {
    paddingTop: 4,
    paddingBottom: 2,
    gap: 2,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
    paddingVertical: 4,
    marginBottom: 4,
  },
  backText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
  title: {
    fontFamily: FONTS.extraBold,
    fontSize: 24,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
  },
  cardShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.055,
    shadowRadius: 18,
    elevation: 3,
  },
  heroCard: {
    borderRadius: RADII.card,
    padding: 18,
    alignItems: 'center',
  },
  heroHeadline: {
    fontFamily: FONTS.extraBold,
    fontSize: 26,
    letterSpacing: -0.5,
    marginTop: 4,
  },
  heroSub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  kpiRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  kpiBox: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  kpiVal: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  kpiLbl: {
    fontFamily: FONTS.regular,
    fontSize: 11,
  },
  chainSection: {
    width: '100%',
    gap: 8,
  },
  sectionKicker: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    letterSpacing: 0.7,
    paddingHorizontal: 2,
  },
  sectionCard: {
    borderRadius: RADII.card,
    paddingVertical: 16,
    paddingHorizontal: 14,
    gap: 12,
  },
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    paddingHorizontal: 2,
  },
  grid30: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  dayCell: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  emptyCopy: {
    fontFamily: FONTS.regular,
    fontSize: 13,
  },
  habitList: {
    marginHorizontal: -14,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  habitIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitName: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  habitMeta: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    marginTop: 1,
  },
  divider: {
    height: 1,
    marginLeft: 58,
    marginRight: 14,
    opacity: 0.65,
  },
  shieldHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  shieldTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  shieldIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldSubText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    paddingHorizontal: 2,
    marginTop: 2,
  },
  shieldRescueBtn: {
    height: 40,
    borderRadius: RADII.pill,
    backgroundColor: '#0EA5E9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  shieldRescueBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
});

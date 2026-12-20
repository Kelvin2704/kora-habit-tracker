import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Award, CheckCircle2, ChevronLeft } from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getDarkRimStyle,
  getGlassCardStyle,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { HexBadgeGraphic } from '../components/CelebrationGraphics';
import { MilestoneSheetModal } from '../components/MilestoneSheetModal';
import {
  computeKoraMilestones,
  KoraMilestone,
  MilestoneCategory,
} from '../utils/milestones';

interface MilestonesScreenProps {
  onBack: () => void;
}

const CATEGORY_ORDER: MilestoneCategory[] = ['start', 'streak', 'volume'];

export const MilestonesScreen: React.FC<MilestonesScreenProps> = ({ onBack }) => {
  const {
    state,
    theme,
    myPods,
    getOverallStreak,
    getDayStats,
    getHabitBestStreak,
  } = useKora();

  const { width } = useWindowDimensions();
  const cols = width < 350 ? 2 : 3;
  const colWidthPct = cols === 2 ? '48.2%' : '31.5%';

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);
  const streak = getOverallStreak();

  const [selectedMilestone, setSelectedMilestone] = useState<KoraMilestone | null>(null);

  const milestones = useMemo(
    () =>
      computeKoraMilestones({
        habits: state.habits,
        logs: state.logs,
        overallStreak: streak,
        podCount: myPods.length,
        getDayStats,
        getHabitBestStreak,
        dict,
        unlockedMilestones: state.unlockedMilestones,
      }),
    [
      state.habits,
      state.logs,
      state.unlockedMilestones,
      streak,
      myPods.length,
      getDayStats,
      getHabitBestStreak,
      dict,
    ]
  );

  const unlockedCount = milestones.filter((m) => m.unlocked).length;
  const completionPct =
    milestones.length > 0 ? Math.round((unlockedCount / milestones.length) * 100) : 0;

  const groupedSections = useMemo(() => {
    const titleMap: Record<MilestoneCategory, string> = {
      start: dict.milestoneCatStart,
      streak: dict.milestoneCatStreak,
      volume: dict.milestoneCatVolume,
    };
    return CATEGORY_ORDER.map((category) => {
      const items = milestones.filter((m) => m.category === category);
      const groupUnlocked = items.filter((m) => m.unlocked).length;
      return {
        category,
        title: titleMap[category],
        items,
        groupUnlocked,
      };
    });
  }, [milestones, dict]);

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
          {dict.milestonesPageTitle}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {dict.milestonesPageSub}
        </Text>
      </View>

      {/* Summary Card */}
      <View
        style={[
          styles.summaryCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getDarkRimStyle(theme),
          glassCard,
        ]}
      >
        <View style={styles.summaryTopRow}>
          <View style={styles.summaryIconRow}>
            <View style={[styles.summaryIconBox, { backgroundColor: theme.amberSoft }]}>
              <Award size={18} color={theme.amber} strokeWidth={2.2} />
            </View>
            <View>
              <Text style={[styles.summaryCount, { color: theme.textPrimary }]}>
                {unlockedCount} / {milestones.length}
              </Text>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                {dict.milestonesSummaryUnlocked(unlockedCount, milestones.length)}
              </Text>
            </View>
          </View>
          <View
            style={[
              BADGE_XS,
              {
                backgroundColor:
                  unlockedCount > 0 ? theme.amberSoft : theme.surfaceSubtle,
              },
            ]}
          >
            <Text
              style={[
                BADGE_XS_TEXT,
                { color: unlockedCount > 0 ? theme.amber : theme.textSecondary },
              ]}
            >
              {completionPct}%
            </Text>
          </View>
        </View>

        <View style={[styles.progressTrack, { backgroundColor: theme.surfaceSubtle }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: theme.brand,
                width: `${Math.max(completionPct > 0 ? 6 : 0, completionPct)}%`,
              },
            ]}
          />
        </View>
      </View>

      {/* Categorized Grids */}
      {groupedSections.map((group) => (
        <View
          key={group.category}
          style={[
            styles.groupCard,
            { backgroundColor: theme.card },
            !theme.isDark && !theme.isGlass && styles.cardShadow,
            getDarkRimStyle(theme),
            glassCard,
          ]}
        >
          <View style={styles.groupHeader}>
            <Text style={[styles.groupTitle, { color: theme.textPrimary }]}>
              {group.title}
            </Text>
            <View
              style={[
                BADGE_XS,
                {
                  backgroundColor:
                    group.groupUnlocked > 0 ? theme.amberSoft : theme.surfaceSubtle,
                },
              ]}
            >
              <Text
                style={[
                  BADGE_XS_TEXT,
                  {
                    color:
                      group.groupUnlocked > 0 ? theme.amber : theme.textSecondary,
                  },
                ]}
              >
                {group.groupUnlocked}/{group.items.length}
              </Text>
            </View>
          </View>

          <View style={styles.gridWrap}>
            {group.items.map((m) => {
              const pct = Math.min(
                100,
                Math.round((m.current / Math.max(1, m.target)) * 100)
              );
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setSelectedMilestone(m)}
                  style={(statePress) => {
                    const hovered = Boolean(
                      (statePress as { hovered?: boolean }).hovered
                    );
                    return [
                      styles.gridItem,
                      WEB_EASE_TRANSITION,
                      Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                      {
                        width: colWidthPct,
                        backgroundColor:
                          statePress.pressed || hovered
                            ? theme.surfaceSubtle
                            : theme.isDark
                              ? 'rgba(255,255,255,0.03)'
                              : 'rgba(28,25,23,0.02)',
                        opacity: statePress.pressed ? 0.8 : 1,
                      },
                    ];
                  }}
                >
                  <HexBadgeGraphic
                    valueLabel={m.valueLabel}
                    unitLabel={m.unitLabel}
                    tone={m.tone}
                    unlocked={m.unlocked}
                    isDark={theme.isDark}
                    size={64}
                  />
                  <Text
                    numberOfLines={2}
                    style={[
                      styles.badgeTitle,
                      {
                        color: m.unlocked ? theme.textPrimary : theme.textSecondary,
                      },
                    ]}
                  >
                    {m.title}
                  </Text>

                  {m.unlocked ? (
                    <View
                      style={[
                        styles.statusRow,
                        { backgroundColor: theme.brandLight },
                      ]}
                    >
                      <CheckCircle2 size={11} color={theme.brand} strokeWidth={2.4} />
                      <Text style={[styles.statusDoneText, { color: theme.brand }]}>
                        {dict.milestonesUnlockedBadge}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.lockedProgressBox}>
                      <View
                        style={[
                          styles.miniTrack,
                          { backgroundColor: theme.surfaceSubtle },
                        ]}
                      >
                        <View
                          style={[
                            styles.miniFill,
                            {
                              backgroundColor: theme.brand,
                              width: `${pct}%`,
                            },
                          ]}
                        />
                      </View>
                      <Text
                        style={[styles.lockedRatioText, { color: theme.textSecondary }]}
                      >
                        {m.current}/{m.target}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}

      <MilestoneSheetModal
        milestone={selectedMilestone}
        onClose={() => setSelectedMilestone(null)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 112,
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
  summaryCard: {
    borderRadius: RADII.card,
    padding: 16,
    gap: 12,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  summaryIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCount: {
    fontFamily: FONTS.extraBold,
    fontSize: 18,
    fontVariant: ['tabular-nums'],
  },
  summaryLabel: {
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  progressTrack: {
    height: 8,
    borderRadius: RADII.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  groupCard: {
    borderRadius: RADII.card,
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  groupTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gridItem: {
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 6,
  },
  badgeTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 15,
    minHeight: 30,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADII.pill,
  },
  statusDoneText: {
    fontFamily: FONTS.bold,
    fontSize: 10,
  },
  lockedProgressBox: {
    width: '82%',
    alignItems: 'center',
    gap: 4,
  },
  miniTrack: {
    width: '100%',
    height: 4,
    borderRadius: RADII.pill,
    overflow: 'hidden',
  },
  miniFill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  lockedRatioText: {
    fontFamily: FONTS.medium,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
});

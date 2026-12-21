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
import { Award, Check, CheckCircle2, ChevronLeft, Compass } from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getDarkRimStyle,
  getGlassCardStyle,
  getOutlinedBrandStyle,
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

type MilestoneFilter = 'all' | 'unlocked' | 'locked';

const CATEGORY_ORDER: MilestoneCategory[] = [
  'start',
  'streak',
  'resilience',
  'mastery',
  'rhythm',
];

const ROADMAP_STREAK_IDS = [
  'streak_3',
  'streak_7',
  'streak_14',
  'streak_21',
  'streak_30',
  'streak_66',
  'streak_100',
];

export const MilestonesScreen: React.FC<MilestonesScreenProps> = ({ onBack }) => {
  const {
    state,
    theme,
    myPods,
    streakShields,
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
  const [filter, setFilter] = useState<MilestoneFilter>('all');

  const shieldUsedCount = streakShields.protectedDates.length;
  const reflectionCount = Object.keys(state.dailyReflections ?? {}).length;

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
        shieldUsedCount,
        reflectionCount,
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
      shieldUsedCount,
      reflectionCount,
    ]
  );

  const unlockedCount = milestones.filter((m) => m.unlocked).length;
  const completionPct =
    milestones.length > 0 ? Math.round((unlockedCount / milestones.length) * 100) : 0;

  const roadmapNodes = useMemo(
    () =>
      ROADMAP_STREAK_IDS.map((id) => milestones.find((m) => m.id === id)).filter(
        (m): m is KoraMilestone => Boolean(m)
      ),
    [milestones]
  );

  const nextCloseMilestone = useMemo(() => {
    const locked = milestones.filter((m) => !m.unlocked);
    if (locked.length === 0) return null;
    return locked.sort(
      (a, b) =>
        b.current / Math.max(1, b.target) - a.current / Math.max(1, a.target)
    )[0];
  }, [milestones]);

  const groupedSections = useMemo(() => {
    const titleMap: Record<MilestoneCategory, string> = {
      start: dict.milestoneCatStart,
      streak: dict.milestoneCatStreak,
      resilience: dict.milestoneCatResilience,
      mastery: dict.milestoneCatMastery,
      rhythm: dict.milestoneCatRhythm,
    };
    return CATEGORY_ORDER.map((category) => {
      const allInCat = milestones.filter((m) => m.category === category);
      const groupUnlocked = allInCat.filter((m) => m.unlocked).length;
      const items =
        filter === 'all'
          ? allInCat
          : allInCat.filter((m) =>
              filter === 'unlocked' ? m.unlocked : !m.unlocked
            );
      return {
        category,
        title: titleMap[category],
        items,
        totalInCat: allInCat.length,
        groupUnlocked,
      };
    }).filter((g) => g.items.length > 0);
  }, [milestones, dict, filter]);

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

        {nextCloseMilestone && (
          <Pressable
            onPress={() => setSelectedMilestone(nextCloseMilestone)}
            style={({ pressed }) => [
              styles.nextTargetHintRow,
              {
                backgroundColor: theme.surfaceSubtle,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <Compass size={14} color={theme.brand} strokeWidth={2.3} />
            <Text
              numberOfLines={1}
              style={[styles.nextTargetText, { color: theme.textPrimary }]}
            >
              {dict.milestonesNextTarget(
                nextCloseMilestone.title,
                Math.max(1, nextCloseMilestone.target - nextCloseMilestone.current)
              )}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Biểu đồ lộ trình duy trì (Habit Maintenance Progression Chart) */}
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getDarkRimStyle(theme),
          glassCard,
        ]}
      >
        <View style={{ gap: 2 }}>
          <Text style={[styles.groupTitle, { color: theme.textPrimary }]}>
            {dict.milestonesRoadmapTitle}
          </Text>
          <Text style={[styles.roadmapSub, { color: theme.textSecondary }]}>
            {dict.milestonesRoadmapSub}
          </Text>
        </View>

        <View style={styles.roadmapRow}>
          {roadmapNodes.map((node, idx) => {
            const isNextTarget =
              !node.unlocked &&
              (idx === 0 || roadmapNodes[idx - 1].unlocked);
            const nodeBg = node.unlocked
              ? '#10B981'
              : isNextTarget
              ? theme.brandLight
              : theme.surfaceSubtle;
            const nodeBorder = node.unlocked
              ? '#10B981'
              : isNextTarget
              ? theme.brand
              : theme.lineMuted;
            return (
              <React.Fragment key={node.id}>
                {idx > 0 && (
                  <View
                    style={[
                      styles.roadmapConnector,
                      {
                        backgroundColor: node.unlocked
                          ? '#10B981'
                          : isNextTarget
                          ? theme.brand
                          : theme.lineMuted,
                        opacity: node.unlocked || isNextTarget ? 0.85 : 0.45,
                      },
                    ]}
                  />
                )}
                <Pressable
                  onPress={() => setSelectedMilestone(node)}
                  style={({ pressed }) => [
                    styles.roadmapNodeCol,
                    WEB_EASE_TRANSITION,
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    { opacity: pressed ? 0.78 : 1 },
                  ]}
                >
                  <View
                    style={[
                      styles.roadmapCircle,
                      {
                        backgroundColor: nodeBg,
                        borderColor: nodeBorder,
                        borderWidth: isNextTarget ? 2 : 1.5,
                      },
                    ]}
                  >
                    {node.unlocked ? (
                      <Check size={14} color="#FFFFFF" strokeWidth={2.8} />
                    ) : (
                      <Text
                        style={[
                          styles.roadmapValText,
                          {
                            color: isNextTarget
                              ? theme.brand
                              : theme.textSecondary,
                          },
                        ]}
                      >
                        {node.valueLabel}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.roadmapDayLbl,
                      {
                        color: node.unlocked
                          ? '#059669'
                          : isNextTarget
                          ? theme.brand
                          : theme.textSecondary,
                        fontFamily:
                          node.unlocked || isNextTarget
                            ? FONTS.bold
                            : FONTS.medium,
                      },
                    ]}
                  >
                    {node.valueLabel}d
                  </Text>
                </Pressable>
              </React.Fragment>
            );
          })}
        </View>
      </View>

      {/* Filter Pills */}
      <View style={styles.filterRow}>
        {(
          [
            { key: 'all', label: `${dict.milestonesFilterAll} (${milestones.length})` },
            { key: 'unlocked', label: `${dict.milestonesFilterUnlocked} (${unlockedCount})` },
            {
              key: 'locked',
              label: `${dict.milestonesFilterLocked} (${milestones.length - unlockedCount})`,
            },
          ] as { key: MilestoneFilter; label: string }[]
        ).map((item) => {
          const active = filter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={({ pressed }) => [
                styles.filterChip,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                active
                  ? getOutlinedBrandStyle(theme)
                  : {
                      backgroundColor: theme.card,
                      borderWidth: 1.25,
                      borderColor: theme.lineMuted,
                    },
                { opacity: pressed ? 0.78 : 1 },
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  { color: active ? theme.brand : theme.textSecondary },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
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
                {group.groupUnlocked}/{group.totalInCat}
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
  nextTargetHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
  },
  nextTargetText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  roadmapSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  roadmapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingVertical: 4,
  },
  roadmapConnector: {
    flex: 1,
    minWidth: 6,
    height: 3,
    borderRadius: 999,
    marginBottom: 18,
    marginHorizontal: 1,
  },
  roadmapNodeCol: {
    alignItems: 'center',
    gap: 5,
    width: 34,
  },
  roadmapCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roadmapValText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  roadmapDayLbl: {
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  filterChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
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

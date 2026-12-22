import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  BarChart3,
  Camera,
  ChevronRight,
  Coffee,
  LogIn,
  LogOut,
  Pencil,
  RefreshCw,
  Settings,
  Star,
  Upload,
  Users,
  X,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getBlurBackdropStyle,
  getDarkRimStyle,
  getGlassCardStyle,
  getOutlinedBrandStyle,
  getPastel,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict, getFocusGoalLabel } from '../i18n/translations';
import { addDays, getToday, toDateKey } from '../utils/dates';
import { FocusGoal } from '../types/habit';
import { HabitIcon } from '../components/HabitIcon';
import {
  KoraAvatar,
  resizeImageFileToAvatarDataUrl,
  SAMPLE_AVATAR_PRESETS,
} from '../components/KoraArtwork';
import { HexBadgeGraphic } from '../components/CelebrationGraphics';
import { MilestoneSheetModal } from '../components/MilestoneSheetModal';
import {
  AppReviewModal,
  loadSavedAppReview,
  SavedAppReview,
  SupportCoffeeModal,
} from '../components/AccountSupportModals';
import { KORA_SUPPORT_CONFIG } from '../config/support';
import { computeKoraMilestones, KoraMilestone } from '../utils/milestones';

interface AccountScreenProps {
  onOpenSettings: () => void;
  onOpenInsights: () => void;
  onOpenStreakDetail?: () => void;
  onOpenMilestones?: () => void;
  onOpenAuth: () => void;
  onOpenPodDetail: (podId: string) => void;
  onOpenDiscoverPods: () => void;
}

const FOCUS_GOALS: FocusGoal[] = ['health', 'focus', 'mindfulness', 'balance'];
const RHYTHM_BAR_COUNT = 16;

export const AccountScreen: React.FC<AccountScreenProps> = ({
  onOpenSettings,
  onOpenInsights,
  onOpenStreakDetail,
  onOpenMilestones,
  onOpenAuth,
  onOpenPodDetail,
  onOpenDiscoverPods,
}) => {
  const {
    state,
    theme,
    activeHabits,
    isGuestMode,
    guestHabitLimit,
    isSyncingCloud,
    myPods,
    currentUserId,
    getOverallStreak,
    getHabitBestStreak,
    getDayStats,
    getHabit30DayRate,
    syncNowWithCloud,
    signOutAccount,
    updateProfile,
    showToast,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);

  const [editOpen, setEditOpen] = useState(false);
  const [coffeeOpen, setCoffeeOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [savedReview, setSavedReview] = useState<SavedAppReview | null>(null);
  const [selectedMilestone, setSelectedMilestone] = useState<KoraMilestone | null>(null);
  const [nameDraft, setNameDraft] = useState(state.profile.name);
  const [bioDraft, setBioDraft] = useState(state.profile.bio ?? '');
  const [goalDraft, setGoalDraft] = useState<FocusGoal>(state.profile.focusGoal);
  const [avatarDraft, setAvatarDraft] = useState<string | undefined>(
    state.profile.avatarUrl
  );

  useEffect(() => {
    let active = true;
    loadSavedAppReview().then((review) => {
      if (active && review) setSavedReview(review);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (editOpen) {
      setNameDraft(state.profile.name);
      setBioDraft(state.profile.bio ?? '');
      setGoalDraft(state.profile.focusGoal);
      setAvatarDraft(state.profile.avatarUrl);
    }
  }, [
    editOpen,
    state.profile.name,
    state.profile.bio,
    state.profile.focusGoal,
    state.profile.avatarUrl,
  ]);

  const trimmedName = state.profile.name.trim();
  const streak = getOverallStreak();
  const avg30DayRate = useMemo(() => {
    if (activeHabits.length === 0) return 0;
    const sum = activeHabits.reduce((acc, h) => acc + getHabit30DayRate(h), 0);
    return Math.round(sum / activeHabits.length);
  }, [activeHabits, getHabit30DayRate]);

  const filledBars = Math.max(
    avg30DayRate > 0 ? 1 : 0,
    Math.round((avg30DayRate / 100) * RHYTHM_BAR_COUNT)
  );
  const googleAvatarUrl = state.guestAccount?.avatarUrl;

  const last7Keys = useMemo(() => {
    const today = getToday();
    const keys: string[] = [];
    for (let i = 6; i >= 0; i--) {
      keys.push(toDateKey(addDays(today, -i)));
    }
    return keys;
  }, []);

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
        shieldUsedCount: state.streakShields?.protectedDates.length ?? 0,
        reflectionCount: Object.keys(state.dailyReflections ?? {}).length,
      }),
    [
      state.habits,
      state.logs,
      state.unlockedMilestones,
      state.streakShields,
      state.dailyReflections,
      streak,
      myPods.length,
      getDayStats,
      getHabitBestStreak,
      dict,
    ]
  );

  const unlockedMilestonesCount = useMemo(
    () => milestones.filter((m) => m.unlocked).length,
    [milestones]
  );

  const handleSaveProfile = () => {
    updateProfile({
      name: nameDraft,
      bio: bioDraft,
      focusGoal: goalDraft,
      avatarUrl: avatarDraft,
    });
    setEditOpen(false);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          {dict.accountTitle}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {dict.accountSub}
        </Text>
      </View>

      {/* Profile Hero Card (Clean Avatar + Identity + Rhythm without Cover Banner) */}
      <View
        style={[
          styles.heroCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getDarkRimStyle(theme),
          glassCard,
        ]}
      >
        <View style={styles.profileBody}>
          {/* Top Identity Row: Avatar + Basic Info + Edit Button */}
          <View style={styles.identityTopRow}>
            <Pressable
              onPress={() => setEditOpen(true)}
              style={({ pressed }) => [
                styles.avatarPressable,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                { opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <KoraAvatar
                size={68}
                avatarUrl={state.profile.avatarUrl}
                name={state.profile.name}
                theme={theme}
                borderColor={theme.surfaceSubtle}
                borderWidth={2.5}
              />
              <View
                style={[
                  styles.avatarCameraBadge,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.lineMuted,
                  },
                ]}
              >
                <Camera size={12} color={theme.brand} strokeWidth={2.3} />
              </View>
            </Pressable>

            <View style={styles.identityBlock}>
              <View style={styles.nameRow}>
                <Text
                  numberOfLines={1}
                  style={[styles.heroName, { color: theme.textPrimary }]}
                >
                  {trimmedName || dict.accountGuestLabel}
                </Text>
                <View
                  style={[
                    BADGE_XS,
                    {
                      backgroundColor: isGuestMode
                        ? theme.surfaceSubtle
                        : theme.brandLight,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      BADGE_XS_TEXT,
                      { color: isGuestMode ? theme.textSecondary : theme.brand },
                    ]}
                  >
                    {isGuestMode
                      ? dict.guestBadge(activeHabits.length, guestHabitLimit)
                      : getFocusGoalLabel(lang, state.profile.focusGoal)}
                  </Text>
                </View>
              </View>

              {!isGuestMode && state.guestAccount?.userEmail && (
                <Text
                  numberOfLines={1}
                  style={[styles.emailText, { color: theme.textSecondary }]}
                >
                  {state.guestAccount.userEmail}
                </Text>
              )}

              <Text
                numberOfLines={2}
                style={[styles.bioText, { color: theme.textSecondary }]}
              >
                {state.profile.bio?.trim() ||
                  (isGuestMode
                    ? `${getFocusGoalLabel(lang, state.profile.focusGoal)} · ${dict.profileDefaultBio}`
                    : dict.profileDefaultBio)}
              </Text>
            </View>

            <Pressable
              onPress={() => setEditOpen(true)}
              accessibilityLabel={dict.editProfileBtn}
              style={({ pressed }) => [
                styles.heroEditOrb,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  backgroundColor: theme.brandLight,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <Pencil size={14} color={theme.brand} strokeWidth={2.3} />
            </Pressable>
          </View>

          {/* Subtle 30-Day Rhythm Strip */}
          <View
            style={[
              styles.rhythmPillBox,
              { backgroundColor: theme.surfaceSubtle },
            ]}
          >
            <View style={styles.rhythmHeaderRow}>
              <Text style={[styles.rhythmLabel, { color: theme.textSecondary }]}>
                {dict.accountRhythmLabel}
              </Text>
              <Text style={[styles.rhythmPctText, { color: theme.brand }]}>
                {avg30DayRate}%
              </Text>
            </View>
            <View style={styles.rhythmBarsRow}>
              {Array.from({ length: RHYTHM_BAR_COUNT }).map((_, idx) => {
                const active = idx < filledBars;
                const barColor = !active
                  ? theme.card
                  : idx < 5
                  ? '#5EEAD4'
                  : idx < 11
                  ? '#10B981'
                  : '#22C55E';
                return (
                  <View
                    key={idx}
                    style={[styles.rhythmTick, { backgroundColor: barColor }]}
                  />
                );
              })}
            </View>
          </View>
        </View>

        {/* 3-Column Stat Footer (tap Streak for Streak Detail, Habits/Rate for Insights) */}
        <View
          style={[
            styles.statsFooter,
            { borderTopColor: theme.surfaceSubtle },
          ]}
        >
          <Pressable
            onPress={onOpenInsights}
            style={({ pressed }) => [
              styles.statCell,
              WEB_EASE_TRANSITION,
              { opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <Text style={[styles.statVal, { color: theme.textPrimary }]}>
              {activeHabits.length}
            </Text>
            <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
              {dict.accountStatsHabits}
            </Text>
          </Pressable>
          <Pressable
            onPress={onOpenStreakDetail ?? onOpenInsights}
            style={({ pressed }) => [
              styles.statCell,
              styles.statCellMid,
              WEB_EASE_TRANSITION,
              { borderColor: theme.surfaceSubtle, opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <Text style={[styles.statVal, { color: theme.amber }]}>
              {streak}
            </Text>
            <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
              {dict.accountStatsStreak}
            </Text>
          </Pressable>
          <Pressable
            onPress={onOpenInsights}
            style={({ pressed }) => [
              styles.statCell,
              WEB_EASE_TRANSITION,
              { opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <Text style={[styles.statVal, { color: theme.brand }]}>
              {avg30DayRate}%
            </Text>
            <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
              {dict.accountStatsRate}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Milestones Showcase Card */}
      <View
        style={[
          styles.menuCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getDarkRimStyle(theme),
          glassCard,
        ]}
      >
        <View style={styles.podsSectionHeader}>
          <View style={styles.podsSectionTitleRow}>
            <Text style={[styles.podsSectionTitle, { color: theme.textPrimary }]}>
              {dict.milestonesSectionTitle}
            </Text>
            <View
              style={[
                BADGE_XS,
                {
                  backgroundColor:
                    unlockedMilestonesCount > 0 ? theme.amberSoft : theme.surfaceSubtle,
                },
              ]}
            >
              <Text
                style={[
                  BADGE_XS_TEXT,
                  {
                    color:
                      unlockedMilestonesCount > 0 ? theme.amber : theme.textSecondary,
                  },
                ]}
              >
                {dict.milestonesProgressPill(unlockedMilestonesCount, milestones.length)}
              </Text>
            </View>
          </View>
          {onOpenMilestones && (
            <Pressable
              onPress={onOpenMilestones}
              accessibilityLabel={dict.milestonesSeeAllBtn}
              style={({ pressed }) => [
                BADGE_XS,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                getOutlinedBrandStyle(theme),
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 2,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                {dict.milestonesSeeAllBtn}
              </Text>
              <ChevronRight size={12} color={theme.brand} strokeWidth={2.4} />
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.milestonesStrip}
        >
          {[...milestones]
            .sort((a, b) => Number(b.unlocked) - Number(a.unlocked))
            .map((m) => (
            <Pressable
              key={m.id}
              onPress={() => setSelectedMilestone(m)}
              style={(statePress) => {
                const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
                return [
                  styles.milestoneItem,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  {
                    backgroundColor:
                      statePress.pressed || hovered
                        ? theme.surfaceSubtle
                        : 'transparent',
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
                size={68}
              />
              <Text
                numberOfLines={2}
                style={[
                  styles.milestoneName,
                  {
                    color: m.unlocked ? theme.textPrimary : theme.textSecondary,
                    fontFamily: m.unlocked ? FONTS.bold : FONTS.medium,
                  },
                ]}
              >
                {m.title}
              </Text>
              <Text
                style={[
                  styles.milestoneRatio,
                  { color: m.unlocked ? theme.mint : theme.textSecondary },
                ]}
              >
                {m.unlocked ? '✓' : `${m.current}/${m.target}`}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* My Micro-Pods Summary & Quick Entry */}
      <View
        style={[
          styles.menuCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getDarkRimStyle(theme),
          glassCard,
        ]}
      >
        <View style={styles.podsSectionHeader}>
          <View style={styles.podsSectionTitleRow}>
            <Text style={[styles.podsSectionTitle, { color: theme.textPrimary }]}>
              {dict.accountPodsTitle}
            </Text>
            {myPods.length > 0 && (
              <View style={[BADGE_XS, { backgroundColor: theme.brandLight }]}>
                <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                  {myPods.length}
                </Text>
              </View>
            )}
          </View>
          <Pressable
            onPress={onOpenDiscoverPods}
            style={({ pressed }) => [
              BADGE_XS,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              getOutlinedBrandStyle(theme),
              { opacity: pressed ? 0.78 : 1 },
            ]}
          >
            <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
              {dict.accountPodsExploreBtn}
            </Text>
          </Pressable>
        </View>

        {myPods.length === 0 ? (
          <>
            <View style={[styles.divider, { backgroundColor: theme.lineMuted }]} />
            <Pressable
              onPress={isGuestMode ? onOpenAuth : onOpenDiscoverPods}
              style={(statePress) => {
                const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
                return [
                  styles.menuRow,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  {
                    backgroundColor:
                      statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
                  },
                ];
              }}
            >
              <View style={[styles.menuIconBox, { backgroundColor: theme.brandLight }]}>
                <Users size={17} color={theme.brand} strokeWidth={2.1} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.menuSub, { color: theme.textSecondary }]}>
                  {dict.accountPodsEmpty}
                </Text>
              </View>
              <ChevronRight size={17} color={theme.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </>
        ) : (
          myPods.map((pod) => {
            const pastel = getPastel(pod.habitColor, theme.isDark);
            const doneToday = pod.members.filter(
              (m) => m.todayStatus === 'done' || m.todayStatus === 'rest'
            ).length;
            const totalMembers = Math.max(1, pod.members.length);
            const podPct = Math.round((doneToday / totalMembers) * 100);
            const sortedMembers = [...pod.members].sort((a, b) => {
              const aDays = last7Keys.filter(
                (k) => a.recentDays[k] === 'done' || a.recentDays[k] === 'rest'
              ).length;
              const bDays = last7Keys.filter(
                (k) => b.recentDays[k] === 'done' || b.recentDays[k] === 'rest'
              ).length;
              const aScore =
                aDays * 100 +
                a.currentStreak * 10 +
                (a.todayStatus === 'done' ? 10 : a.todayStatus === 'rest' ? 5 : 0);
              const bScore =
                bDays * 100 +
                b.currentStreak * 10 +
                (b.todayStatus === 'done' ? 10 : b.todayStatus === 'rest' ? 5 : 0);
              return bScore - aScore || a.displayName.localeCompare(b.displayName);
            });
            const myRankIdx = sortedMembers.findIndex(
              (m) => m.userId === currentUserId
            );
            const myRank = myRankIdx >= 0 ? myRankIdx + 1 : null;

            return (
              <React.Fragment key={pod.id}>
                <View style={[styles.divider, { backgroundColor: theme.lineMuted }]} />
                <Pressable
                  onPress={() => onOpenPodDetail(pod.id)}
                  style={(statePress) => {
                    const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
                    return [
                      styles.podCompactRow,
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
                  <View style={styles.podCompactMain}>
                    <View style={[styles.menuIconBox, { backgroundColor: pastel.bg }]}>
                      <HabitIcon name={pod.habitIcon} size={17} color={pastel.fg} />
                    </View>
                    <View style={{ flex: 1, gap: 1 }}>
                      <Text
                        numberOfLines={1}
                        style={[styles.menuTitle, { color: theme.textPrimary }]}
                      >
                        {pod.title || pod.habitName}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.podSubMeta, { color: theme.textSecondary }]}
                      >
                        {myRank ? `#${myRank} · ` : ''}
                        {pod.inviteCode}
                      </Text>
                    </View>
                    <View style={styles.podRightStack}>
                      <View style={styles.podAvatarStack}>
                        {pod.members.slice(0, 3).map((m, i) => (
                          <View
                            key={m.userId}
                            style={i > 0 ? { marginLeft: -6 } : undefined}
                          >
                            <KoraAvatar
                              size={18}
                              avatarUrl={m.avatarUrl}
                              name={m.displayName}
                              theme={theme}
                              borderColor={theme.card}
                              borderWidth={1.5}
                            />
                          </View>
                        ))}
                      </View>
                      <Text
                        style={[
                          styles.podRowRatioText,
                          { color: podPct >= 100 ? '#22C55E' : theme.brand },
                        ]}
                      >
                        {doneToday}/{totalMembers}
                      </Text>
                      <ChevronRight size={16} color={theme.textSecondary} strokeWidth={2.2} />
                    </View>
                  </View>

                  <View
                    style={[
                      styles.podRowTrack,
                      { backgroundColor: theme.surfaceSubtle },
                    ]}
                  >
                    <View
                      style={[
                        styles.podRowFill,
                        {
                          backgroundColor: podPct >= 100 ? '#22C55E' : '#10B981',
                          width: `${podPct}%`,
                        },
                      ]}
                    />
                  </View>
                </Pressable>
              </React.Fragment>
            );
          })
        )}
      </View>

      {/* Borderless Grouped Navigation Menu */}
      <View
        style={[
          styles.menuCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getDarkRimStyle(theme),
          glassCard,
        ]}
      >
        {isGuestMode && (
          <>
            <Pressable
              onPress={onOpenAuth}
              style={(statePress) => {
                const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
                return [
                  styles.menuRow,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  {
                    backgroundColor:
                      statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
                  },
                ];
              }}
            >
              <View style={[styles.menuIconBox, { backgroundColor: theme.brandLight }]}>
                <LogIn size={17} color={theme.brand} strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.menuTitle, { color: theme.brand }]}>
                  {dict.guestSyncCta}
                </Text>
                <Text numberOfLines={1} style={[styles.menuSub, { color: theme.textSecondary }]}>
                  {dict.guestAccountPromptBody}
                </Text>
              </View>
              <ChevronRight size={17} color={theme.brand} strokeWidth={2.2} />
            </Pressable>
            <View style={[styles.divider, { backgroundColor: theme.lineMuted }]} />
          </>
        )}

        <Pressable
          onPress={onOpenInsights}
          style={(statePress) => {
            const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
            return [
              styles.menuRow,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              {
                backgroundColor:
                  statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
              },
            ];
          }}
        >
          <View style={[styles.menuIconBox, { backgroundColor: theme.brandLight }]}>
            <BarChart3 size={17} color={theme.brand} strokeWidth={2.1} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuTitle, { color: theme.textPrimary }]}>
              {dict.accountInsightsTitle}
            </Text>
            <Text numberOfLines={1} style={[styles.menuSub, { color: theme.textSecondary }]}>
              {dict.accountInsightsSub}
            </Text>
          </View>
          <ChevronRight size={17} color={theme.textSecondary} strokeWidth={2.2} />
        </Pressable>

        <View style={[styles.divider, { backgroundColor: theme.lineMuted }]} />

        <Pressable
          onPress={onOpenSettings}
          style={(statePress) => {
            const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
            return [
              styles.menuRow,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              {
                backgroundColor:
                  statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
              },
            ];
          }}
        >
          <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceSubtle }]}>
            <Settings size={17} color={theme.textPrimary} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuTitle, { color: theme.textPrimary }]}>
              {dict.accountSettingsBtn}
            </Text>
            <Text numberOfLines={1} style={[styles.menuSub, { color: theme.textSecondary }]}>
              {dict.accountSettingsSub}
            </Text>
          </View>
          <ChevronRight size={17} color={theme.textSecondary} strokeWidth={2.2} />
        </Pressable>

        {!isGuestMode && (
          <>
            <View style={[styles.divider, { backgroundColor: theme.lineMuted }]} />

            <Pressable
              disabled={isSyncingCloud}
              onPress={() => {
                syncNowWithCloud();
              }}
              style={(statePress) => {
                const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
                return [
                  styles.menuRow,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  {
                    backgroundColor:
                      statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
                    opacity: isSyncingCloud ? 0.6 : 1,
                  },
                ];
              }}
            >
              <View style={[styles.menuIconBox, { backgroundColor: theme.brandLight }]}>
                <RefreshCw size={17} color={theme.brand} strokeWidth={2.1} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.menuTitle, { color: theme.textPrimary }]}>
                  {isSyncingCloud ? dict.cloudSyncingBtn : dict.cloudSyncNowBtn}
                </Text>
                <Text numberOfLines={1} style={[styles.menuSub, { color: theme.textSecondary }]}>
                  {dict.cloudSyncedBadge(state.guestAccount?.userEmail || 'Cloud')}
                </Text>
              </View>
              <ChevronRight size={17} color={theme.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </>
        )}
      </View>

      {/* Quiet, understated community support & feedback section */}
      <View style={styles.quietSectionWrap}>
        <Text style={[styles.quietSectionCaption, { color: theme.textSecondary }]}>
          {dict.accountQuietGroupCaption}
        </Text>
        <View
          style={[
            styles.menuCard,
            { backgroundColor: theme.card },
            !theme.isDark && !theme.isGlass && styles.quietCardShadow,
            getDarkRimStyle(theme),
            glassCard,
          ]}
        >
          {KORA_SUPPORT_CONFIG.showBuyMeACoffee && (
            <>
              <Pressable
                onPress={() => setCoffeeOpen(true)}
                style={(statePress) => {
                  const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
                  return [
                    styles.quietRow,
                    WEB_EASE_TRANSITION,
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    {
                      backgroundColor:
                        statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
                    },
                  ];
                }}
              >
                <View style={[styles.quietIconBox, { backgroundColor: theme.surfaceSubtle }]}>
                  <Coffee size={15} color={theme.textSecondary} strokeWidth={1.9} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.quietTitle, { color: theme.textPrimary }]}>
                    {dict.coffeeRowTitle}
                  </Text>
                  <Text numberOfLines={1} style={[styles.quietSub, { color: theme.textSecondary }]}>
                    {dict.coffeeRowSub}
                  </Text>
                </View>
                <ChevronRight
                  size={15}
                  color={theme.textSecondary}
                  strokeWidth={2}
                  style={styles.quietChevron}
                />
              </Pressable>

              <View style={[styles.quietDivider, { backgroundColor: theme.lineMuted }]} />
            </>
          )}

          <Pressable
            onPress={() => setReviewOpen(true)}
            style={(statePress) => {
              const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
              return [
                styles.quietRow,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  backgroundColor:
                    statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
                },
              ];
            }}
          >
            <View style={[styles.quietIconBox, { backgroundColor: theme.surfaceSubtle }]}>
              <Star size={15} color={theme.textSecondary} strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.quietTitle, { color: theme.textPrimary }]}>
                {dict.reviewRowTitle}
              </Text>
              <Text numberOfLines={1} style={[styles.quietSub, { color: theme.textSecondary }]}>
                {savedReview ? dict.reviewRowRatedSub(savedReview.rating) : dict.reviewRowSub}
              </Text>
            </View>
            <ChevronRight
              size={15}
              color={theme.textSecondary}
              strokeWidth={2}
              style={styles.quietChevron}
            />
          </Pressable>
        </View>
      </View>

      {/* Bottom Neutral Ghost Sign Out Action */}
      {!isGuestMode && (
        <Pressable
          onPress={() => {
            signOutAccount();
          }}
          style={(statePress) => {
            const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
            return [
              styles.ghostSignOutBtn,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              {
                backgroundColor:
                  statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
                opacity: statePress.pressed ? 0.72 : 1,
              },
            ];
          }}
        >
          <LogOut size={15} color={theme.textSecondary} strokeWidth={2} />
          <Text style={[styles.ghostSignOutText, { color: theme.textSecondary }]}>
            {dict.cloudSignOutBtn}
          </Text>
        </Pressable>
      )}

      {/* Earned / In-Progress Hex Badge Sheet (Image 2 style with blurred backdrop) */}
      <MilestoneSheetModal
        milestone={selectedMilestone}
        onClose={() => setSelectedMilestone(null)}
      />

      {/* Gentle Buy Me a Coffee & App Review Sheets */}
      {KORA_SUPPORT_CONFIG.showBuyMeACoffee && (
        <SupportCoffeeModal
          visible={coffeeOpen}
          onClose={() => setCoffeeOpen(false)}
          theme={theme}
          lang={lang}
          userName={trimmedName}
          showToast={showToast}
        />
      )}
      <AppReviewModal
        visible={reviewOpen}
        onClose={() => setReviewOpen(false)}
        theme={theme}
        lang={lang}
        userName={trimmedName}
        existingReview={savedReview}
        onSaved={setSavedReview}
        showToast={showToast}
      />

      {/* Edit Profile Modal (Avatar Upload / Google Photo / Sample Presets + Name + Bio + Goal) */}
      <Modal
        visible={editOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setEditOpen(false)}
      >
        <Pressable
          style={[styles.modalBackdrop, getBlurBackdropStyle(theme.isDark)]}
          onPress={() => setEditOpen(false)}
        >
          <Pressable
            style={[styles.modalSheet, { backgroundColor: theme.card }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.handle, { backgroundColor: theme.surfaceHover }]} />

            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                {dict.editProfileTitle}
              </Text>
              <Pressable
                onPress={() => setEditOpen(false)}
                style={({ pressed }) => [
                  styles.modalCloseBtn,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.72 : 1 },
                ]}
              >
                <X size={16} color={theme.textSecondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalBody}
              keyboardShouldPersistTaps="handled"
            >
              {/* Avatar Editor */}
              <View style={styles.avatarEditSection}>
                <KoraAvatar
                  size={68}
                  avatarUrl={avatarDraft}
                  name={nameDraft || state.profile.name}
                  theme={theme}
                />
                <View style={styles.avatarActionBtns}>
                  {Platform.OS === 'web' && (
                    <View style={styles.uploadBtnWrap}>
                      <View
                        style={[
                          BADGE_XS,
                          getOutlinedBrandStyle(theme),
                          { gap: 5 },
                        ]}
                      >
                        <Upload size={12} color={theme.brand} strokeWidth={2.2} />
                        <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                          {dict.avatarUploadBtn}
                        </Text>
                      </View>
                      {React.createElement('input', {
                        type: 'file',
                        accept: 'image/*',
                        onChange: async (e: {
                          target: { files?: FileList | null; value: string };
                        }) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          try {
                            const dataUrl = await resizeImageFileToAvatarDataUrl(file);
                            setAvatarDraft(dataUrl);
                          } catch {
                            showToast('Could not load image');
                          }
                        },
                        style: {
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          opacity: 0,
                          cursor: 'pointer',
                        },
                      })}
                    </View>
                  )}

                  {googleAvatarUrl && (
                    <Pressable
                      onPress={() => setAvatarDraft(googleAvatarUrl)}
                      style={({ pressed }) => [
                        BADGE_XS,
                        WEB_EASE_TRANSITION,
                        Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                        avatarDraft === googleAvatarUrl
                          ? getOutlinedBrandStyle(theme)
                          : { backgroundColor: theme.surfaceSubtle },
                        { opacity: pressed ? 0.78 : 1 },
                      ]}
                    >
                      <Text
                        style={[
                          BADGE_XS_TEXT,
                          {
                            color:
                              avatarDraft === googleAvatarUrl
                                ? theme.brand
                                : theme.textSecondary,
                          },
                        ]}
                      >
                        {dict.avatarUseGoogleBtn}
                      </Text>
                    </Pressable>
                  )}
                </View>

                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  {dict.avatarPresetsLabel}
                </Text>
                <View style={styles.presetsRow}>
                  {SAMPLE_AVATAR_PRESETS.map((preset) => {
                    const active = avatarDraft === preset.id;
                    return (
                      <Pressable
                        key={preset.id}
                        onPress={() => setAvatarDraft(preset.id)}
                        style={({ pressed }) => [
                          styles.presetAvatarBtn,
                          WEB_EASE_TRANSITION,
                          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                          {
                            backgroundColor: preset.bg,
                            borderColor: active ? theme.brand : 'transparent',
                            borderWidth: 2,
                            opacity: pressed ? 0.78 : 1,
                          },
                        ]}
                      >
                        <Text style={styles.presetEmoji}>{preset.emoji}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  {dict.profileName}
                </Text>
                <TextInput
                  value={nameDraft}
                  onChangeText={setNameDraft}
                  placeholder={dict.profileNamePlaceholder}
                  placeholderTextColor={theme.textSecondary}
                  maxLength={32}
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      color: theme.textPrimary,
                    },
                  ]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  {dict.profileBioLabel}
                </Text>
                <TextInput
                  value={bioDraft}
                  onChangeText={setBioDraft}
                  placeholder={dict.profileBioPlaceholder}
                  placeholderTextColor={theme.textSecondary}
                  maxLength={80}
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      color: theme.textPrimary,
                    },
                  ]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  {dict.profileGoal}
                </Text>
                <View style={styles.goalChips}>
                  {FOCUS_GOALS.map((g) => {
                    const active = goalDraft === g;
                    return (
                      <Pressable
                        key={g}
                        onPress={() => setGoalDraft(g)}
                        style={({ pressed }) => [
                          styles.goalChip,
                          WEB_EASE_TRANSITION,
                          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                          active
                            ? getOutlinedBrandStyle(theme)
                            : {
                                backgroundColor: theme.surfaceSubtle,
                                borderColor: 'transparent',
                                borderWidth: 1.25,
                              },
                          { opacity: pressed ? 0.78 : 1 },
                        ]}
                      >
                        <Text
                          style={[
                            styles.goalChipText,
                            { color: active ? theme.brand : theme.textSecondary },
                          ]}
                        >
                          {getFocusGoalLabel(lang, g)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </ScrollView>

            {/* Sticky Footer Save */}
            <View style={[styles.stickyFooter, { borderTopColor: theme.lineMuted }]}>
              <Pressable
                onPress={handleSaveProfile}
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
                  style={styles.saveBtn}
                >
                  <Text style={styles.saveBtnText}>{dict.saveProfile}</Text>
                </LinearGradient>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
  heroCard: {
    borderRadius: RADII.card,
    overflow: 'hidden',
  },
  cardShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  profileBody: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
    gap: 14,
  },
  identityTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarPressable: {
    position: 'relative',
    flexShrink: 0,
  },
  avatarCameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEditOrb: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
  rhythmPillBox: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
  },
  rhythmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rhythmLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
  },
  rhythmPctText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  rhythmBarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  rhythmTick: {
    flex: 1,
    height: 8,
    borderRadius: 3,
  },
  identityBlock: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroName: {
    fontFamily: FONTS.bold,
    fontSize: 18,
  },
  emailText: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
  },
  bioText: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  statsFooter: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 2,
  },
  statCellMid: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  statVal: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
  },
  ghostSignOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADII.pill,
    marginTop: 4,
  },
  ghostSignOutText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
  menuCard: {
    borderRadius: RADII.card,
    overflow: 'hidden',
  },
  podsSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 8,
  },
  podsSectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  podsSectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
  },
  podCompactRow: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
  },
  podCompactMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  podSubMeta: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  podRightStack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  podAvatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  podRowTrack: {
    height: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  podRowFill: {
    height: '100%',
    borderRadius: 999,
  },
  podRowRatioText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  menuIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14.5,
  },
  menuSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 1,
  },
  divider: {
    height: 1,
    marginLeft: 60,
    marginRight: 14,
    opacity: 0.65,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.44)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    borderTopLeftRadius: RADII.sheet,
    borderTopRightRadius: RADII.sheet,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 0,
    maxHeight: '88%',
    gap: 10,
    flexShrink: 1,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: FONTS.bold,
    fontSize: 18,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    gap: 14,
    paddingBottom: 6,
  },
  avatarEditSection: {
    alignItems: 'center',
    gap: 10,
  },
  avatarActionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  uploadBtnWrap: {
    position: 'relative',
    overflow: 'hidden',
  },
  presetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  presetAvatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetEmoji: {
    fontSize: 18,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  textInput: {
    height: 44,
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    fontFamily: FONTS.medium,
    fontSize: 14.5,
  },
  goalChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  goalChip: {
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  goalChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
  },
  saveBtn: {
    height: 46,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  stickyFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingBottom: 20,
  },
  milestonesStrip: {
    paddingHorizontal: 10,
    paddingBottom: 14,
    paddingTop: 2,
    gap: 6,
  },
  milestoneItem: {
    width: 96,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 3,
  },
  milestoneName: {
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },
  milestoneRatio: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  quietSectionWrap: {
    gap: 6,
    marginTop: 2,
  },
  quietSectionCaption: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    paddingHorizontal: 4,
    opacity: 0.78,
  },
  quietCardShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  quietRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  quietIconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quietTitle: {
    fontFamily: FONTS.medium,
    fontSize: 13.5,
  },
  quietSub: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    marginTop: 1,
    opacity: 0.9,
  },
  quietDivider: {
    height: 1,
    marginLeft: 55,
    marginRight: 14,
    opacity: 0.55,
  },
  quietChevron: {
    opacity: 0.55,
  },
});

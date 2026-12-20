import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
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
  Check,
  ChevronRight,
  Copy,
  Globe,
  Layers,
  List,
  Lock,
  Plus,
  RefreshCw,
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
  getGlassCardStyle,
  getOutlinedBrandStyle,
  getPastel,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import {
  getDict,
  getFocusGoalLabel,
  getTimeOfDayLabel,
} from '../i18n/translations';
import {
  CommunityBlueprint,
  FocusGoal,
  Habit,
  MicroPod,
  PodChallengeDays,
} from '../types/habit';
import { AnimatedFilterStage } from '../components/AnimatedFilterStage';
import { FolderTabsSheet } from '../components/FolderTabsSheet';
import { HabitIcon } from '../components/HabitIcon';
import { KoraAvatar } from '../components/KoraArtwork';
import { SwipeableBlueprintDeck } from '../components/SwipeableBlueprintDeck';

interface DiscoverScreenProps {
  initialSubTab?: 'blueprints' | 'pods';
  onCloneBlueprint: (blueprint: CommunityBlueprint) => void;
  onOpenAuth: () => void;
  onOpenPodDetail: (podId: string) => void;
}

type DiscoverSubTab = 'blueprints' | 'pods';
type DiscoverCategoryFilter = 'All' | FocusGoal;

const WEB_OUTLINE_NONE =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined;

const DISCOVER_CATEGORIES: DiscoverCategoryFilter[] = [
  'All',
  'health',
  'focus',
  'mindfulness',
  'balance',
];

const CHALLENGE_DURATIONS: PodChallengeDays[] = [0, 7, 14, 21];

export const DiscoverScreen: React.FC<DiscoverScreenProps> = ({
  initialSubTab,
  onCloneBlueprint,
  onOpenAuth,
  onOpenPodDetail,
}) => {
  const {
    state,
    theme,
    activeHabits,
    isGuestMode,
    communityBlueprints,
    isLoadingBlueprints,
    refreshCommunityBlueprints,
    myPods,
    openPods,
    isLoadingPods,
    refreshPods,
    createPodForHabit,
    previewPodForJoin,
    joinPod,
    showToast,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);

  const [subTab, setSubTab] = useState<DiscoverSubTab>(initialSubTab ?? 'blueprints');

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [discoverCategory, setDiscoverCategory] =
    useState<DiscoverCategoryFilter>('All');
  const [bpViewMode, setBpViewMode] = useState<'list' | 'stack'>('stack');
  const bpSliderX = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.timing(bpSliderX, {
      toValue: bpViewMode === 'stack' ? 30 : 0,
      duration: 340,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [bpViewMode, bpSliderX]);
  const [inviteInput, setInviteInput] = useState('');
  const [joiningCode, setJoiningCode] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedHabitId, setSelectedHabitId] = useState<string>('');
  const [podTitleDraft, setPodTitleDraft] = useState('');
  const [podDescDraft, setPodDescDraft] = useState('');
  const [podDurationDraft, setPodDurationDraft] =
    useState<PodChallengeDays>(14);
  const [podIsOpenDraft, setPodIsOpenDraft] = useState(true);
  const [creatingPod, setCreatingPod] = useState(false);
  const [createPodError, setCreatePodError] = useState<string | null>(null);
  const [openingPreviewId, setOpeningPreviewId] = useState<string | null>(null);
  const [joinPreview, setJoinPreview] = useState<{
    pod: MicroPod;
    willAutoAddHabit: boolean;
  } | null>(null);
  const [confirmingJoin, setConfirmingJoin] = useState(false);

  const filteredBlueprints = useMemo(() => {
    if (discoverCategory === 'All') return communityBlueprints;
    return communityBlueprints.filter((bp) => bp.category === discoverCategory);
  }, [communityBlueprints, discoverCategory]);

  const adoptedBlueprintIds = useMemo(
    () =>
      new Set(
        activeHabits.map((h) => h.sourceBlueprintId).filter(Boolean) as string[]
      ),
    [activeHabits]
  );

  const activeHabitMatchKeys = useMemo(
    () =>
      new Set(
        activeHabits.map((h) =>
          h.name.trim().toLowerCase().replace(/\s+/g, ' ')
        )
      ),
    [activeHabits]
  );

  const handleRefresh = () => {
    if (subTab === 'blueprints') {
      void refreshCommunityBlueprints();
    } else {
      void refreshPods();
    }
  };

  const handleCopyInvite = async (code: string) => {
    try {
      if (
        Platform.OS === 'web' &&
        typeof navigator !== 'undefined' &&
        navigator.clipboard
      ) {
        await navigator.clipboard.writeText(code);
        showToast(dict.podsCodeCopied(code));
      }
    } catch {
      // ignore clipboard errors cleanly
    }
  };

  const handleJoinByCode = async () => {
    const clean = inviteInput.trim().toUpperCase();
    if (!clean) return;
    setJoiningCode(true);
    const res = await previewPodForJoin(clean);
    setJoiningCode(false);
    if (!res.pod) return;
    if (res.alreadyMember) {
      setInviteInput('');
      onOpenPodDetail(res.pod.id);
      return;
    }
    setJoinPreview({ pod: res.pod, willAutoAddHabit: res.willAutoAddHabit });
  };

  const handleOpenPodPreview = async (pod: MicroPod) => {
    setOpeningPreviewId(pod.id);
    const res = await previewPodForJoin(pod.id);
    setOpeningPreviewId(null);
    if (!res.pod) return;
    if (res.alreadyMember) {
      onOpenPodDetail(res.pod.id);
      return;
    }
    setJoinPreview({ pod: res.pod, willAutoAddHabit: res.willAutoAddHabit });
  };

  const handleConfirmJoinPod = async () => {
    if (!joinPreview) return;
    setConfirmingJoin(true);
    const res = await joinPod(joinPreview.pod.id);
    setConfirmingJoin(false);
    if (res.ok) {
      setJoinPreview(null);
      setInviteInput('');
      if (res.podId) onOpenPodDetail(res.podId);
    }
  };

  const openCreateModal = () => {
    const defaultHabit = activeHabits[0];
    setSelectedHabitId(defaultHabit?.id ?? '');
    setPodTitleDraft(defaultHabit?.name ?? '');
    setPodDescDraft(defaultHabit?.note ?? '');
    setPodDurationDraft(14);
    setPodIsOpenDraft(true);
    setCreatePodError(null);
    setCreateModalOpen(true);
  };

  const handleSubmitCreatePod = async () => {
    const habit =
      activeHabits.find((h) => h.id === selectedHabitId) ?? activeHabits[0];
    if (!habit) {
      setCreatePodError(dict.podsNoHabitsHint);
      return;
    }
    setCreatePodError(null);
    setCreatingPod(true);
    const res = await createPodForHabit({
      habit,
      title: podTitleDraft.trim() || habit.name,
      description: podDescDraft.trim(),
      challengeDays: podDurationDraft,
      isOpen: podIsOpenDraft,
    });
    setCreatingPod(false);
    if (res.podId) {
      setCreateModalOpen(false);
      onOpenPodDetail(res.podId);
    } else if (res.requiresAuth) {
      setCreateModalOpen(false);
    } else if (res.error) {
      setCreatePodError(res.error);
    }
  };

  const isRefreshing =
    subTab === 'blueprints' ? isLoadingBlueprints : isLoadingPods;

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Standard Left-Aligned Kora Header */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {dict.discoverTitle}
          </Text>
          <Pressable
            onPress={handleRefresh}
            style={({ pressed }) => [
              BADGE_XS,
              WEB_EASE_TRANSITION,
              WEB_OUTLINE_NONE,
              getOutlinedBrandStyle(theme),
              { gap: 5, opacity: pressed || isRefreshing ? 0.72 : 1 },
            ]}
          >
            <RefreshCw size={12} color={theme.brand} strokeWidth={2.2} />
            <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
              {dict.discoverRefreshBtn}
            </Text>
          </Pressable>
        </View>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {dict.discoverMainSub}
        </Text>
      </View>

      {/* Connected Folder Tabs: Blueprints | Micro-Pods */}
      <FolderTabsSheet<DiscoverSubTab>
        theme={theme}
        activeKey={subTab}
        onChange={(nextTab) => {
          setSubTab(nextTab);
          if (nextTab === 'blueprints' && communityBlueprints.length === 0) {
            void refreshCommunityBlueprints();
          } else if (nextTab === 'pods' && !isGuestMode && myPods.length === 0) {
            void refreshPods();
          }
        }}
        tabs={[
          { key: 'blueprints', label: dict.tabDiscoverBlueprints },
          {
            key: 'pods',
            label:
              myPods.length > 0
                ? `${dict.tabDiscoverPods} (${myPods.length})`
                : dict.tabDiscoverPods,
          },
        ]}
      >
      {subTab === 'blueprints' ? (
        <View style={styles.sectionStack}>
          {/* Focus Goal Filters + Icon-Only List/Stack Toggle on Same Row */}
          <View style={styles.filterAndViewRow}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flex: 1 }}
              contentContainerStyle={styles.filterRow}
            >
              {DISCOVER_CATEGORIES.map((cat) => {
                const active = discoverCategory === cat;
                const label =
                  cat === 'All'
                    ? dict.allPeriods
                    : getFocusGoalLabel(lang, cat);
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setDiscoverCategory(cat)}
                    style={({ pressed }) => [
                      styles.filterChip,
                      WEB_EASE_TRANSITION,
                      WEB_OUTLINE_NONE,
                      {
                        backgroundColor: active
                          ? theme.brandLight
                          : theme.surfaceSubtle,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: active ? theme.brand : theme.textSecondary },
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View
              style={[
                styles.viewModeSwitch,
                { backgroundColor: theme.surfaceSubtle },
              ]}
            >
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.viewModeSlider,
                  {
                    backgroundColor: theme.ink,
                    transform: [{ translateX: bpSliderX }],
                  },
                ]}
              />
              <Pressable
                accessibilityLabel={dict.todayViewTimeline}
                onPress={() => setBpViewMode('list')}
                style={({ pressed }) => [
                  styles.viewModeBtn,
                  WEB_EASE_TRANSITION,
                  WEB_OUTLINE_NONE,
                  { opacity: pressed ? 0.78 : 1, zIndex: 2 },
                ]}
              >
                <List
                  size={15}
                  color={
                    bpViewMode === 'list'
                      ? theme.isDark
                        ? '#1C1917'
                        : '#FFFFFF'
                      : theme.textSecondary
                  }
                  strokeWidth={2.2}
                />
              </Pressable>
              <Pressable
                accessibilityLabel={dict.todayViewStack}
                onPress={() => setBpViewMode('stack')}
                style={({ pressed }) => [
                  styles.viewModeBtn,
                  WEB_EASE_TRANSITION,
                  WEB_OUTLINE_NONE,
                  { opacity: pressed ? 0.78 : 1, zIndex: 2 },
                ]}
              >
                <Layers
                  size={15}
                  color={
                    bpViewMode === 'stack'
                      ? theme.isDark
                        ? '#1C1917'
                        : '#FFFFFF'
                      : theme.textSecondary
                  }
                  strokeWidth={2.2}
                />
              </Pressable>
            </View>
          </View>

          <AnimatedFilterStage
            filterKey={`${discoverCategory}:${bpViewMode}`}
            orderIndex={
              (bpViewMode === 'stack' ? 10 : 0) +
              DISCOVER_CATEGORIES.indexOf(discoverCategory)
            }
            backgroundColor={theme.isGlass ? 'transparent' : theme.card}
          >
          {isLoadingBlueprints && filteredBlueprints.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: theme.isDark ? theme.surfaceSubtle : theme.card,
                  borderWidth: 1,
                  borderColor: theme.isDark
                    ? 'rgba(255, 255, 255, 0.12)'
                    : 'rgba(28, 25, 23, 0.08)',
                },
                !theme.isDark && !theme.isGlass && styles.softShadow,
              ]}
            >
              <ActivityIndicator size="small" color={theme.brand} />
            </View>
          ) : filteredBlueprints.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: theme.isDark ? theme.surfaceSubtle : theme.card,
                  borderWidth: 1,
                  borderColor: theme.isDark
                    ? 'rgba(255, 255, 255, 0.12)'
                    : 'rgba(28, 25, 23, 0.08)',
                },
                !theme.isDark && !theme.isGlass && styles.softShadow,
              ]}
            >
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                {dict.discoverEmptyTitle}
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                {dict.discoverEmptySub}
              </Text>
            </View>
          ) : bpViewMode === 'stack' ? (
            <SwipeableBlueprintDeck
              items={filteredBlueprints}
              adoptedIds={adoptedBlueprintIds}
              activeMatchKeys={activeHabitMatchKeys}
              theme={theme}
              language={lang}
              onCloneBlueprint={onCloneBlueprint}
            />
          ) : (
            <View style={styles.list}>
              {filteredBlueprints.map((bp) => {
                const pastel = getPastel(bp.color, theme.isDark);
                const normalizedBpName = bp.name
                  .trim()
                  .toLowerCase()
                  .replace(/\s+/g, ' ');
                const alreadyAdopted =
                  adoptedBlueprintIds.has(bp.id) ||
                  activeHabitMatchKeys.has(normalizedBpName);
                const freqText =
                  bp.days.length === 7
                    ? dict.everyDay
                    : dict.daysPerWk(bp.days.length);
                const modeLabel =
                  bp.type === 'counter'
                    ? `${bp.target} ${bp.unit}`
                    : dict.simpleCheckin;

                return (
                  <View
                    key={bp.id}
                    style={[
                      styles.blueprintCard,
                      {
                        backgroundColor: theme.isDark ? theme.surfaceSubtle : theme.card,
                        borderWidth: 1,
                        borderColor: theme.isDark
                          ? 'rgba(255, 255, 255, 0.12)'
                          : 'rgba(28, 25, 23, 0.085)',
                      },
                      !theme.isDark && !theme.isGlass && styles.softShadow,
                    ]}
                  >
                    <View style={styles.bpAuthorHeader}>
                      <KoraAvatar
                        size={32}
                        avatarUrl={bp.authorAvatarUrl}
                        name={bp.authorName}
                        theme={theme}
                      />
                      <View style={{ flex: 1, gap: 1 }}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.bpAuthorName,
                            { color: theme.textPrimary },
                          ]}
                        >
                          {bp.authorName}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.bpAuthorMeta,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {getFocusGoalLabel(lang, bp.category)} ·{' '}
                          {dict.discoverAdoptions(bp.adoptionsCount)}
                        </Text>
                      </View>
                    </View>

                    {Boolean(bp.note?.trim()) && (
                      <Text
                        style={[
                          styles.blueprintNoteText,
                          { color: theme.textPrimary },
                        ]}
                      >
                        {bp.note.trim()}
                      </Text>
                    )}

                    <View
                      style={[
                        styles.bpHabitRow,
                        { borderTopColor: theme.lineMuted },
                      ]}
                    >
                      <View
                        style={[styles.iconBox, { backgroundColor: pastel.bg }]}
                      >
                        <HabitIcon name={bp.icon} size={18} color={pastel.fg} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text
                          numberOfLines={1}
                          style={[styles.habitName, { color: theme.textPrimary }]}
                        >
                          {bp.name}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.metaText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {getTimeOfDayLabel(lang, bp.timeOfDay)} · {bp.time} ·{' '}
                          {modeLabel} · {freqText}
                        </Text>
                      </View>

                      <Pressable
                        onPress={() => onCloneBlueprint(bp)}
                        style={({ pressed }) => [
                          styles.bpApplyBtn,
                          WEB_EASE_TRANSITION,
                          WEB_OUTLINE_NONE,
                          alreadyAdopted
                            ? { backgroundColor: theme.surfaceSubtle }
                            : { backgroundColor: theme.brandLight },
                          { opacity: pressed ? 0.78 : 1 },
                        ]}
                      >
                        {alreadyAdopted ? (
                          <Check
                            size={13}
                            color={theme.textSecondary}
                            strokeWidth={2.4}
                          />
                        ) : (
                          <Plus
                            size={13}
                            color={theme.brand}
                            strokeWidth={2.4}
                          />
                        )}
                        <Text
                          style={[
                            styles.bpApplyText,
                            {
                              color: alreadyAdopted
                                ? theme.textSecondary
                                : theme.brand,
                            },
                          ]}
                        >
                          {alreadyAdopted
                            ? dict.discoverAdoptedBadge
                            : dict.discoverAdoptBtn}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
          </AnimatedFilterStage>
        </View>
      ) : (
        /* Micro-Pods (3-5 Members Silent Check-in + 1-Tap Cheer) */
        <View style={styles.sectionStack}>
          <Text style={[styles.sectionSub, { color: theme.textSecondary }]}>
            {dict.discoverPodsSub}
          </Text>

          {isGuestMode ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: theme.isDark ? theme.surfaceSubtle : theme.card,
                  borderWidth: 1,
                  borderColor: theme.isDark
                    ? 'rgba(255, 255, 255, 0.12)'
                    : 'rgba(28, 25, 23, 0.085)',
                },
                !theme.isDark && !theme.isGlass && styles.softShadow,
              ]}
            >
              <View
                style={[
                  styles.podGuestIcon,
                  { backgroundColor: theme.brandLight },
                ]}
              >
                <Users size={22} color={theme.brand} strokeWidth={2.1} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                {dict.podsGuestTitle}
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                {dict.podsGuestBody}
              </Text>
              <Pressable
                onPress={onOpenAuth}
                style={({ pressed }) => [
                  styles.guestSignInBtn,
                  WEB_EASE_TRANSITION,
                  WEB_OUTLINE_NONE,
                  getOutlinedBrandStyle(theme),
                  { opacity: pressed ? 0.78 : 1 },
                ]}
              >
                <Text style={[styles.bpApplyText, { color: theme.brand }]}>
                  {dict.podsGuestBtn}
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* Create Pod + Join via Invite Code */}
              <View
                style={[
                  styles.podToolbarCard,
                  {
                    backgroundColor: theme.isDark ? theme.surfaceSubtle : theme.card,
                    borderWidth: 1,
                    borderColor: theme.isDark
                      ? 'rgba(255, 255, 255, 0.12)'
                      : 'rgba(28, 25, 23, 0.085)',
                  },
                  !theme.isDark && !theme.isGlass && styles.softShadow,
                ]}
              >
                <TextInput
                  value={inviteInput}
                  onChangeText={setInviteInput}
                  maxLength={10}
                  autoCapitalize="characters"
                  placeholder={dict.podsJoinPlaceholder}
                  placeholderTextColor={theme.textSecondary}
                  onSubmitEditing={() => {
                    void handleJoinByCode();
                  }}
                  style={[
                    styles.inviteInput,
                    {
                      backgroundColor: theme.isDark ? theme.card : theme.surfaceSubtle,
                      color: theme.textPrimary,
                    },
                  ]}
                />
                <Pressable
                  disabled={!inviteInput.trim() || joiningCode}
                  onPress={() => {
                    void handleJoinByCode();
                  }}
                  style={({ pressed }) => [
                    styles.toolbarOutlineBtn,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    { backgroundColor: theme.brandLight },
                    {
                      opacity:
                        !inviteInput.trim() || joiningCode
                          ? 0.45
                          : pressed
                          ? 0.78
                          : 1,
                    },
                  ]}
                >
                  <Text style={[styles.bpApplyText, { color: theme.brand }]}>
                    {dict.podsJoinBtn}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={openCreateModal}
                  style={({ pressed }) => [
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    { opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <LinearGradient
                    colors={theme.brandGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.toolbarPrimaryBtn}
                  >
                    <Plus size={14} color="#FFFFFF" strokeWidth={2.4} />
                    <Text style={styles.toolbarPrimaryText}>
                      {dict.podsCreateBtn}
                    </Text>
                  </LinearGradient>
                </Pressable>
              </View>

              {/* Joined Micro-Pods */}
              <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
                {dict.podsMySection}
              </Text>

              {isLoadingPods && myPods.length === 0 ? (
                <View
                  style={[
                    styles.emptyCard,
                    {
                      backgroundColor: theme.isDark ? theme.surfaceSubtle : theme.card,
                      borderWidth: 1,
                      borderColor: theme.isDark
                        ? 'rgba(255, 255, 255, 0.12)'
                        : 'rgba(28, 25, 23, 0.085)',
                    },
                    !theme.isDark && !theme.isGlass && styles.softShadow,
                  ]}
                >
                  <ActivityIndicator size="small" color={theme.brand} />
                </View>
              ) : myPods.length === 0 ? (
                <View
                  style={[
                    styles.emptyCard,
                    {
                      backgroundColor: theme.isDark ? theme.surfaceSubtle : theme.card,
                      borderWidth: 1,
                      borderColor: theme.isDark
                        ? 'rgba(255, 255, 255, 0.12)'
                        : 'rgba(28, 25, 23, 0.085)',
                    },
                    !theme.isDark && !theme.isGlass && styles.softShadow,
                  ]}
                >
                  <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                    {dict.podsEmptyTitle}
                  </Text>
                  <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                    {dict.podsEmptySub}
                  </Text>
                </View>
              ) : (
                <View style={styles.list}>
                  {myPods.map((pod) => {
                    const pastel = getPastel(pod.habitColor, theme.isDark);
                    const doneToday = pod.members.filter(
                      (m) =>
                        m.todayStatus === 'done' || m.todayStatus === 'rest'
                    ).length;
                    const memberTotal = Math.max(1, pod.members.length);
                    const pct = Math.round((doneToday / memberTotal) * 100);

                    return (
                      <Pressable
                        key={pod.id}
                        onPress={() => onOpenPodDetail(pod.id)}
                        style={({ pressed }) => [
                          styles.podCard,
                          WEB_EASE_TRANSITION,
                          WEB_OUTLINE_NONE,
                          {
                            backgroundColor: theme.isDark ? theme.surfaceSubtle : theme.card,
                            borderWidth: 1,
                            borderColor: theme.isDark
                              ? 'rgba(255, 255, 255, 0.12)'
                              : 'rgba(28, 25, 23, 0.085)',
                            opacity: pressed ? 0.92 : 1,
                          },
                          !theme.isDark && !theme.isGlass && styles.softShadow,
                        ]}
                      >
                        <View style={styles.podHeaderRow}>
                          <View
                            style={[
                              styles.iconBox,
                              { backgroundColor: pastel.bg },
                            ]}
                          >
                            <HabitIcon
                              name={pod.habitIcon}
                              size={17}
                              color={pastel.fg}
                            />
                          </View>
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.habitName,
                                { color: theme.textPrimary },
                              ]}
                            >
                              {pod.title || pod.habitName}
                            </Text>
                            <View style={styles.podMetaInline}>
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.metaText,
                                  { color: theme.textSecondary, flexShrink: 1 },
                                ]}
                              >
                                {pod.habitName} ·{' '}
                                {dict.podsChallengeDaysOption(pod.challengeDays)}
                              </Text>
                              <Pressable
                                onPress={(e) => {
                                  e.stopPropagation();
                                  void handleCopyInvite(pod.inviteCode);
                                }}
                                style={[
                                  styles.codeInlineLink,
                                  WEB_OUTLINE_NONE,
                                ]}
                              >
                                {pod.isOpen ? (
                                  <Globe size={10} color={theme.brand} strokeWidth={2.2} />
                                ) : (
                                  <Lock size={10} color={theme.brand} strokeWidth={2.2} />
                                )}
                                <Text style={[styles.codeText, { color: theme.brand }]}>
                                  {pod.inviteCode}
                                </Text>
                                <Copy size={10} color={theme.brand} strokeWidth={2.2} />
                              </Pressable>
                            </View>
                          </View>
                          <View style={styles.podRightStack}>
                            <View style={styles.avatarStackRow}>
                              {pod.members.slice(0, 4).map((m, i) => (
                                <View
                                  key={m.userId}
                                  style={[
                                    styles.stackedAvatar,
                                    i > 0 && { marginLeft: -7 },
                                  ]}
                                >
                                  <KoraAvatar
                                    size={19}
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
                                styles.podInlineRatioText,
                                { color: pct >= 100 ? '#22C55E' : theme.brand },
                              ]}
                            >
                              {doneToday}/{memberTotal}
                            </Text>
                            <ChevronRight
                              size={16}
                              color={theme.textSecondary}
                              strokeWidth={2.1}
                            />
                          </View>
                        </View>

                        {/* Full-width bottom progress line */}
                        <View
                          style={[
                            styles.podProgressTrack,
                            { backgroundColor: theme.surfaceSubtle },
                          ]}
                        >
                          <View
                            style={[
                              styles.podProgressFill,
                              {
                                backgroundColor: pct >= 100 ? '#22C55E' : '#10B981',
                                width: `${pct}%`,
                              },
                            ]}
                          />
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              {/* Open Pods Looking for Members */}
              {openPods.length > 0 && (
                <>
                  <Text
                    style={[
                      styles.sectionHeader,
                      { color: theme.textSecondary, marginTop: 6 },
                    ]}
                  >
                    {dict.podsOpenSection}
                  </Text>
                  <View style={styles.list}>
                    {openPods.map((pod) => {
                      const pastel = getPastel(pod.habitColor, theme.isDark);
                      return (
                        <View
                          key={pod.id}
                          style={[
                            styles.openPodCard,
                            {
                              backgroundColor: theme.isDark ? theme.surfaceSubtle : theme.card,
                              borderWidth: 1,
                              borderColor: theme.isDark
                                ? 'rgba(255, 255, 255, 0.12)'
                                : 'rgba(28, 25, 23, 0.085)',
                            },
                            !theme.isDark && !theme.isGlass && styles.softShadow,
                          ]}
                        >
                          <View
                            style={[
                              styles.iconBox,
                              { backgroundColor: pastel.bg },
                            ]}
                          >
                            <HabitIcon
                              name={pod.habitIcon}
                              size={18}
                              color={pastel.fg}
                            />
                          </View>
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.habitName,
                                { color: theme.textPrimary },
                              ]}
                            >
                              {pod.title || pod.habitName}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.metaText,
                                { color: theme.textSecondary },
                              ]}
                            >
                              {pod.creatorName} · {pod.habitTime} ·{' '}
                              {dict.podsChallengeDaysOption(pod.challengeDays)} ·{' '}
                              {dict.podsMemberCount(
                                pod.memberCount,
                                pod.maxMembers
                              )}
                            </Text>
                          </View>
                          <Pressable
                            disabled={openingPreviewId === pod.id}
                            onPress={() => {
                              void handleOpenPodPreview(pod);
                            }}
                            style={({ pressed }) => [
                              styles.bpApplyBtn,
                              WEB_EASE_TRANSITION,
                              WEB_OUTLINE_NONE,
                              getOutlinedBrandStyle(theme),
                              {
                                opacity:
                                  openingPreviewId === pod.id
                                    ? 0.6
                                    : pressed
                                    ? 0.78
                                    : 1,
                              },
                            ]}
                          >
                            {openingPreviewId === pod.id ? (
                              <ActivityIndicator size="small" color={theme.brand} />
                            ) : (
                              <Text
                                style={[styles.bpApplyText, { color: theme.brand }]}
                              >
                                {dict.podsJoinBtnAction}
                              </Text>
                            )}
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>
                </>
              )}
            </>
          )}
        </View>
      )}
      </FolderTabsSheet>

      {/* Modal: Pick a Habit to Create a New Micro-Pod */}
      <Modal
        visible={createModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateModalOpen(false)}
      >
        <Pressable
          style={[styles.modalBackdrop, getBlurBackdropStyle(theme.isDark)]}
          onPress={() => setCreateModalOpen(false)}
        >
          <Pressable
            style={[styles.modalSheet, { backgroundColor: theme.card }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View
              style={[styles.handle, { backgroundColor: theme.surfaceHover }]}
            />
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  style={[styles.modalTitle, { color: theme.textPrimary }]}
                >
                  {dict.podsSelectHabitTitle}
                </Text>
                <Text
                  style={[styles.modalSub, { color: theme.textSecondary }]}
                >
                  {dict.podsSelectHabitSub}
                </Text>
              </View>
              <Pressable
                onPress={() => setCreateModalOpen(false)}
                style={[
                  styles.modalCloseBtn,
                  WEB_OUTLINE_NONE,
                  { backgroundColor: theme.surfaceSubtle },
                ]}
              >
                <X size={16} color={theme.textSecondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            {activeHabits.length === 0 ? (
              <Text
                style={[
                  styles.emptySub,
                  { color: theme.textSecondary, paddingVertical: 14 },
                ]}
              >
                {dict.podsNoHabitsHint}
              </Text>
            ) : (
              <>
              <ScrollView
                style={styles.modalList}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.modalFormBody}
                keyboardShouldPersistTaps="handled"
              >
                <View style={styles.formField}>
                  <Text style={[styles.formLbl, { color: theme.textSecondary }]}>
                    {dict.podsHabitPickLabel}
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.filterRow}
                  >
                    {activeHabits.map((h) => {
                      const active = (selectedHabitId || activeHabits[0]?.id) === h.id;
                      return (
                        <Pressable
                          key={h.id}
                          onPress={() => {
                            setSelectedHabitId(h.id);
                            if (!podTitleDraft.trim() || activeHabits.some((x) => x.name === podTitleDraft)) {
                              setPodTitleDraft(h.name);
                            }
                          }}
                          style={({ pressed }) => [
                            styles.filterChip,
                            WEB_EASE_TRANSITION,
                            WEB_OUTLINE_NONE,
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
                              styles.filterChipText,
                              { color: active ? theme.brand : theme.textSecondary },
                            ]}
                          >
                            {h.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={styles.formField}>
                  <Text style={[styles.formLbl, { color: theme.textSecondary }]}>
                    {dict.podsTitleLabel}
                  </Text>
                  <TextInput
                    value={podTitleDraft}
                    onChangeText={setPodTitleDraft}
                    maxLength={48}
                    placeholder={dict.podsTitlePlaceholder}
                    placeholderTextColor={theme.textSecondary}
                    style={[
                      styles.modalInput,
                      {
                        backgroundColor: theme.surfaceSubtle,
                        color: theme.textPrimary,
                      },
                    ]}
                  />
                </View>

                <View style={styles.formField}>
                  <Text style={[styles.formLbl, { color: theme.textSecondary }]}>
                    {dict.podsDescLabel}
                  </Text>
                  <TextInput
                    value={podDescDraft}
                    onChangeText={setPodDescDraft}
                    maxLength={100}
                    placeholder={dict.podsDescPlaceholder}
                    placeholderTextColor={theme.textSecondary}
                    style={[
                      styles.modalInput,
                      {
                        backgroundColor: theme.surfaceSubtle,
                        color: theme.textPrimary,
                      },
                    ]}
                  />
                </View>

                <View style={styles.formField}>
                  <Text style={[styles.formLbl, { color: theme.textSecondary }]}>
                    {dict.podsDurationLabel}
                  </Text>
                  <View style={styles.durationRow}>
                    {CHALLENGE_DURATIONS.map((d) => {
                      const active = podDurationDraft === d;
                      return (
                        <Pressable
                          key={d}
                          onPress={() => setPodDurationDraft(d)}
                          style={({ pressed }) => [
                            styles.durationChip,
                            WEB_EASE_TRANSITION,
                            WEB_OUTLINE_NONE,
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
                              styles.filterChipText,
                              { color: active ? theme.brand : theme.textSecondary },
                            ]}
                          >
                            {dict.podsChallengeDaysOption(d)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.formField}>
                  <Text style={[styles.formLbl, { color: theme.textSecondary }]}>
                    {dict.podsVisibilityLabel}
                  </Text>
                  <View style={styles.durationRow}>
                    {[true, false].map((openVal) => {
                      const active = podIsOpenDraft === openVal;
                      return (
                        <Pressable
                          key={String(openVal)}
                          onPress={() => setPodIsOpenDraft(openVal)}
                          style={({ pressed }) => [
                            styles.durationChip,
                            WEB_EASE_TRANSITION,
                            WEB_OUTLINE_NONE,
                            active
                              ? getOutlinedBrandStyle(theme)
                              : {
                                  backgroundColor: theme.surfaceSubtle,
                                  borderColor: 'transparent',
                                  borderWidth: 1.25,
                                },
                            { flex: 1, alignItems: 'center', opacity: pressed ? 0.78 : 1 },
                          ]}
                        >
                          <Text
                            style={[
                              styles.filterChipText,
                              { color: active ? theme.brand : theme.textSecondary },
                            ]}
                          >
                            {openVal ? dict.podsOpenLabel : dict.podsPrivateLabel}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </ScrollView>

              {/* Sticky Footer Create Pod Action */}
              <View style={[styles.stickyFooter, { borderTopColor: theme.lineMuted }]}>
                {Boolean(createPodError) && (
                  <View
                    style={[
                      styles.createErrorBox,
                      { backgroundColor: 'rgba(225, 29, 72, 0.10)' },
                    ]}
                  >
                    <Text style={[styles.createErrorText, { color: theme.danger }]}>
                      {createPodError}
                    </Text>
                  </View>
                )}
                <Pressable
                  disabled={creatingPod}
                  onPress={() => {
                    void handleSubmitCreatePod();
                  }}
                  style={({ pressed }) => [
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    { opacity: creatingPod ? 0.65 : pressed ? 0.88 : 1 },
                  ]}
                >
                  <LinearGradient
                    colors={theme.brandGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.modalPrimaryBtn}
                  >
                    {creatingPod ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.modalPrimaryText}>
                        {dict.podsCreateSubmitBtn}
                      </Text>
                    )}
                  </LinearGradient>
                </Pressable>
              </View>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Join Pod Confirmation Bottom Sheet (Public & Private Invite Preview) */}
      <Modal
        visible={joinPreview !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!confirmingJoin) setJoinPreview(null);
        }}
      >
        <Pressable
          style={[styles.modalBackdrop, getBlurBackdropStyle(theme.isDark)]}
          onPress={() => {
            if (!confirmingJoin) setJoinPreview(null);
          }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[styles.modalSheet, { backgroundColor: theme.card }]}
          >
            <View
              style={[styles.handle, { backgroundColor: theme.surfaceHover }]}
            />
            {joinPreview && (
              <>
                <View style={styles.modalHeader}>
                  <View
                    style={[
                      styles.iconBox,
                      {
                        backgroundColor: getPastel(
                          joinPreview.pod.habitColor,
                          theme.isDark
                        ).bg,
                      },
                    ]}
                  >
                    <HabitIcon
                      name={joinPreview.pod.habitIcon}
                      size={20}
                      color={
                        getPastel(joinPreview.pod.habitColor, theme.isDark).fg
                      }
                    />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={[styles.modalTitle, { color: theme.textPrimary }]}
                    >
                      {dict.podsJoinConfirmTitle}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.habitName,
                        { color: theme.brand, marginTop: 1 },
                      ]}
                    >
                      {joinPreview.pod.title || joinPreview.pod.habitName}
                    </Text>
                  </View>
                  <Pressable
                    disabled={confirmingJoin}
                    onPress={() => setJoinPreview(null)}
                    style={[
                      styles.modalCloseBtn,
                      WEB_OUTLINE_NONE,
                      { backgroundColor: theme.surfaceSubtle },
                    ]}
                  >
                    <X size={16} color={theme.textSecondary} strokeWidth={2.2} />
                  </Pressable>
                </View>

                <View style={styles.previewMetaRow}>
                  <KoraAvatar
                    size={24}
                    name={joinPreview.pod.creatorName}
                    avatarUrl={joinPreview.pod.creatorAvatarUrl}
                    theme={theme}
                  />
                  <Text
                    numberOfLines={1}
                    style={[styles.metaText, { color: theme.textSecondary, flex: 1 }]}
                  >
                    {joinPreview.pod.creatorName} · {joinPreview.pod.habitTime} ·{' '}
                    {dict.podsChallengeDaysOption(joinPreview.pod.challengeDays)} ·{' '}
                    {dict.podsMemberCount(
                      joinPreview.pod.memberCount,
                      joinPreview.pod.maxMembers
                    )}
                  </Text>
                  <View
                    style={[
                      BADGE_XS,
                      { backgroundColor: theme.surfaceSubtle, gap: 4 },
                    ]}
                  >
                    {joinPreview.pod.isOpen ? (
                      <Globe size={11} color={theme.textSecondary} />
                    ) : (
                      <Lock size={11} color={theme.textSecondary} />
                    )}
                    <Text
                      style={[BADGE_XS_TEXT, { color: theme.textSecondary }]}
                    >
                      {joinPreview.pod.isOpen
                        ? dict.podsOpenLabel
                        : dict.podsPrivateLabel}
                    </Text>
                  </View>
                </View>

                {Boolean(joinPreview.pod.description) && (
                  <Text
                    style={[styles.modalSub, { color: theme.textPrimary }]}
                  >
                    {joinPreview.pod.description}
                  </Text>
                )}

                <View
                  style={[
                    styles.previewHabitNoteBox,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}
                >
                  <Text
                    style={[styles.previewHabitNoteText, { color: theme.textSecondary }]}
                  >
                    {joinPreview.willAutoAddHabit
                      ? dict.podsJoinAutoHabitNote(joinPreview.pod.habitName)
                      : dict.podsJoinMatchedHabitNote(joinPreview.pod.habitName)}
                  </Text>
                </View>

                <View
                  style={[
                    styles.previewActionsRow,
                    { borderTopColor: theme.lineMuted },
                  ]}
                >
                  <Pressable
                    disabled={confirmingJoin}
                    onPress={() => setJoinPreview(null)}
                    style={({ pressed }) => [
                      styles.previewCancelBtn,
                      WEB_EASE_TRANSITION,
                      WEB_OUTLINE_NONE,
                      {
                        backgroundColor: theme.surfaceSubtle,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.bpApplyText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {dict.cancelBtn}
                    </Text>
                  </Pressable>
                  <Pressable
                    disabled={confirmingJoin}
                    onPress={() => {
                      void handleConfirmJoinPod();
                    }}
                    style={({ pressed }) => [
                      { flex: 1 },
                      WEB_EASE_TRANSITION,
                      WEB_OUTLINE_NONE,
                      { opacity: confirmingJoin ? 0.65 : pressed ? 0.88 : 1 },
                    ]}
                  >
                    <LinearGradient
                      colors={theme.brandGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.modalPrimaryBtn}
                    >
                      {confirmingJoin ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.modalPrimaryText}>
                          {dict.podsJoinConfirmBtn}
                        </Text>
                      )}
                    </LinearGradient>
                  </Pressable>
                </View>
              </>
            )}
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
    gap: 14,
  },
  header: {
    paddingTop: 4,
    gap: 3,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
  },
  sectionStack: {
    gap: 12,
  },
  sectionSub: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  sectionHeader: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    letterSpacing: 0.2,
    paddingHorizontal: 2,
  },
  filterAndViewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  viewModeSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: 999,
    gap: 2,
    flexShrink: 0,
    position: 'relative',
  },
  viewModeSlider: {
    position: 'absolute',
    top: 3,
    left: 3,
    width: 28,
    height: 28,
    borderRadius: 14,
    zIndex: 1,
  },
  viewModeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  filterChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  list: {
    gap: 10,
  },
  softShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  habitName: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  metaText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  blueprintCard: {
    borderRadius: RADII.card,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 10,
  },
  bpAuthorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bpAuthorName: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
  bpAuthorMeta: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
  },
  blueprintNoteText: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  bpHabitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  bpApplyBtn: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    flexShrink: 0,
  },
  bpApplyText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
  },
  emptyCard: {
    borderRadius: RADII.card,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  podGuestIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  guestSignInBtn: {
    marginTop: 4,
    height: 38,
    paddingHorizontal: 18,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  podToolbarCard: {
    borderRadius: RADII.card,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inviteInput: {
    flex: 1,
    minWidth: 0,
    height: 36,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontFamily: FONTS.semiBold,
    fontSize: 13,
  },
  toolbarOutlineBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  toolbarPrimaryBtn: {
    height: 36,
    paddingHorizontal: 13,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    flexShrink: 0,
  },
  toolbarPrimaryText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 12.5,
  },
  podCard: {
    borderRadius: RADII.card,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 8,
  },
  podHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  podMetaInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  codeInlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexShrink: 0,
  },
  codeText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  leaveBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receivedCheerNote: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  membersList: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 9,
  },
  memberNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  memberName: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
    flexShrink: 1,
  },
  youTag: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
  },
  memberStreak: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
  },
  memberStatusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  memberStatusText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
  },
  cheerGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cheerBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cheerEmoji: {
    fontSize: 14,
  },
  openPodCard: {
    borderRadius: RADII.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 21, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: RADII.sheet,
    borderTopRightRadius: RADII.sheet,
    paddingHorizontal: 16,
    paddingBottom: 0,
    paddingTop: 10,
    maxHeight: '84%',
    gap: 10,
    flexShrink: 1,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 4,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  modalTitle: {
    fontFamily: FONTS.bold,
    fontSize: 17,
  },
  modalSub: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalList: {
    maxHeight: 420,
  },
  modalFormBody: {
    gap: 12,
    paddingBottom: 6,
  },
  formField: {
    gap: 6,
  },
  formLbl: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  modalInput: {
    height: 44,
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
  durationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  durationChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  modalPrimaryBtn: {
    height: 46,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14.5,
  },
  podRightStack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  podProgressTrack: {
    height: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  podProgressFill: {
    height: '100%',
    borderRadius: 999,
  },
  podInlineRatioText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  podProgressLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
  },
  podFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  avatarStackRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackedAvatar: {
    borderRadius: 12,
  },
  stackCountText: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    marginLeft: 7,
  },
  pickHabitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  previewMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewHabitNoteBox: {
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  previewHabitNoteText: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  previewActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingBottom: 20,
    marginTop: 4,
  },
  stickyFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 10,
  },
  createErrorBox: {
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  createErrorText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    lineHeight: 17,
  },
  previewCancelBtn: {
    height: 46,
    paddingHorizontal: 18,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

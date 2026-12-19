import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import {
  Bell,
  Calendar,
  Compass,
  Flame,
  ListChecks,
  Plus,
} from 'lucide-react-native';

import { KoraProvider, useKora } from './src/store/useKoraStore';
import { initPwaInstallListener } from './src/lib/pwa';
import {
  FONTS,
  getGlassCardStyle,
  getPebbleShadowStyle,
  WEB_EASE_TRANSITION,
} from './src/theme/tokens';
import { getDict } from './src/i18n/translations';
import { CommunityBlueprint, Habit, TabKey } from './src/types/habit';
import type { HabitSlot } from './src/utils/schedule';
import { KoraLogo } from './src/components/KoraLogo';
import { KoraAvatar } from './src/components/KoraArtwork';
import { OnboardingStepper } from './src/components/OnboardingStepper';
import { TodayScreen } from './src/screens/TodayScreen';
import { HabitsScreen } from './src/screens/HabitsScreen';
import { DiscoverScreen } from './src/screens/DiscoverScreen';
import { PodDetailScreen } from './src/screens/PodDetailScreen';
import { InsightsScreen } from './src/screens/InsightsScreen';
import { AccountScreen } from './src/screens/AccountScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { HabitDetailModal } from './src/components/HabitDetailModal';
import { DayDetailModal } from './src/components/DayDetailModal';
import { HabitEditorModal } from './src/components/HabitEditorModal';
import { HabitQuickActionsModal } from './src/components/HabitQuickActionsModal';
import { CareModalMode, HabitCareModal } from './src/components/HabitCareModal';
import { NotificationsModal } from './src/components/NotificationsModal';
import { AccountPromptModal } from './src/components/AccountPromptModal';
import { CloudSyncChoiceModal } from './src/components/CloudSyncChoiceModal';
import { CelebrationOverlay } from './src/components/CelebrationOverlay';

const KoraShell: React.FC = () => {
  const {
    state,
    hydrated,
    theme,
    unreadNotifications,
    isGuestMode,
    setSelectedDateKey,
    toastMessage,
    quickCompletionName,
    undoQuickCompletion,
    celebration,
    canCreateMoreHabits,
    requestAccountPrompt,
    getOverallStreak,
  } = useKora();

  const insets = useSafeAreaInsets();
  const dict = getDict(state.settings.language);
  const glassCard = getGlassCardStyle(theme);
  const overallStreak = getOverallStreak();

  const [tab, setTab] = useState<TabKey>('today');
  const [accountView, setAccountView] = useState<
    'profile' | 'insights' | 'podDetail' | 'settings' | 'auth'
  >('profile');
  const [accountPodId, setAccountPodId] = useState<string | null>(null);
  const [discoverSubTab, setDiscoverSubTab] = useState<'blueprints' | 'pods'>('blueprints');
  const [selectedPodId, setSelectedPodId] = useState<string | null>(null);
  const [detailHabitId, setDetailHabitId] = useState<string | null>(null);
  const [dayDetailKey, setDayDetailKey] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editHabitId, setEditHabitId] = useState<string | null>(null);
  const [cloneBlueprint, setCloneBlueprint] =
    useState<CommunityBlueprint | null>(null);
  const [quickAction, setQuickAction] = useState<{ habit: Habit; slot?: HabitSlot } | null>(null);
  const [carePrompt, setCarePrompt] = useState<{
    mode: CareModalMode;
    habit: Habit;
    reopenDetailId?: string;
  } | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [undoFocused, setUndoFocused] = useState(false);
  const showQuickUndo = quickCompletionName !== null && celebration?.kind !== 'streak';

  const navLayoutsRef = useRef<Partial<Record<TabKey, { x: number; width: number }>>>({});
  const navPillX = useRef(new Animated.Value(0)).current;
  const navPillW = useRef(new Animated.Value(0)).current;
  const navPillReadyRef = useRef(false);
  const [navSliderReady, setNavSliderReady] = useState(false);

  const TAB_ORDER: Record<TabKey, number> = {
    today: 0,
    habits: 1,
    discover: 2,
    account: 3,
  };
  const prevTabRef = useRef<TabKey>('today');
  const [visitedTabs, setVisitedTabs] = useState<TabKey[]>(['today']);
  const [leavingTab, setLeavingTab] = useState<TabKey | null>(null);
  const [screenStageWidth, setScreenStageWidth] = useState(440);
  const screenSlideX = useRef(new Animated.Value(0)).current;
  const underScreenOpacity = useRef(new Animated.Value(1)).current;
  const underScreenScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setVisitedTabs((prev) => (prev.includes(tab) ? prev : [...prev, tab]));
    if (prevTabRef.current === tab) return;

    const outgoingTab = prevTabRef.current;
    const dir = TAB_ORDER[tab] >= TAB_ORDER[outgoingTab] ? 1 : -1;
    prevTabRef.current = tab;

    setLeavingTab(outgoingTab);
    const travel = Math.max(300, screenStageWidth);
    // Outgoing page becomes underlay; incoming page slides smoothly on top in tab direction
    screenSlideX.setValue(-dir * travel);
    underScreenOpacity.setValue(1);
    underScreenScale.setValue(1);

    Animated.parallel([
      Animated.timing(screenSlideX, {
        toValue: 0,
        duration: 560,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(underScreenOpacity, {
        toValue: 0.4,
        duration: 520,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(underScreenScale, {
        toValue: 0.955,
        duration: 560,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setLeavingTab(null);
      }
    });
  }, [tab, screenStageWidth, screenSlideX, underScreenOpacity, underScreenScale]);

  const animateNavPill = (x: number, width: number, immediate: boolean) => {
    if (immediate) {
      navPillX.setValue(x);
      navPillW.setValue(width);
      navPillReadyRef.current = true;
      setNavSliderReady(true);
      return;
    }
    Animated.parallel([
      Animated.timing(navPillX, {
        toValue: x,
        duration: 440,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(navPillW, {
        toValue: width,
        duration: 440,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  };

  useEffect(() => {
    const rect = navLayoutsRef.current[tab];
    if (rect) {
      animateNavPill(rect.x, rect.width, !navPillReadyRef.current);
    }
  }, [tab]);

  const handleNavItemLayout = (key: TabKey, e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    navLayoutsRef.current[key] = { x, width };
    if (key === tab) {
      animateNavPill(x, width, !navPillReadyRef.current);
    }
  };

  const { width: windowWidth } = useWindowDimensions();
  const isWideAuth = tab === 'account' && accountView === 'auth' && windowWidth >= 760;

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    initPwaInstallListener();

    const ensureTag = (
      selector: string,
      create: () => HTMLElement
    ) => {
      if (!document.head.querySelector(selector)) {
        document.head.appendChild(create());
      }
    };

    ensureTag('link[rel="manifest"]', () => {
      const link = document.createElement('link');
      link.rel = 'manifest';
      link.href = '/manifest.json';
      return link;
    });
    ensureTag('link[rel="apple-touch-icon"]', () => {
      const link = document.createElement('link');
      link.rel = 'apple-touch-icon';
      link.href = '/icons/apple-touch-icon.png';
      return link;
    });
    ensureTag('meta[name="theme-color"]', () => {
      const meta = document.createElement('meta');
      meta.name = 'theme-color';
      meta.content = '#0F766E';
      return meta;
    });
    ensureTag('meta[name="apple-mobile-web-app-capable"]', () => {
      const meta = document.createElement('meta');
      meta.name = 'apple-mobile-web-app-capable';
      meta.content = 'yes';
      return meta;
    });
  }, []);

  if (!hydrated) {
    return (
      <View style={[styles.loadingWrap, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="small" color={theme.brand} />
      </View>
    );
  }

  if (!state.profile.onboardingCompleted) {
    return (
      <>
        <StatusBar style={theme.isDark ? 'light' : 'dark'} />
        <OnboardingStepper />
      </>
    );
  }

  const openCreateModal = () => {
    if (!canCreateMoreHabits) {
      requestAccountPrompt('limit_5_habits', true);
      return;
    }
    setCloneBlueprint(null);
    setEditHabitId(null);
    setEditorOpen(true);
  };

  const openEditModal = (habitId: string) => {
    setCloneBlueprint(null);
    setEditHabitId(habitId);
    setEditorOpen(true);
  };

  const openCloneBlueprintModal = (bp: CommunityBlueprint) => {
    if (isGuestMode) {
      requestAccountPrompt('community', true);
      return;
    }
    setCloneBlueprint(bp);
    setEditHabitId(null);
    setEditorOpen(true);
  };

  const subtitleText = state.profile.name
    ? dict.greetingWithName(state.profile.name)
    : dict.tagline;

  const webGlassStyle =
    Platform.OS === 'web'
      ? ({
          backdropFilter: theme.isGlass
            ? 'blur(28px) saturate(210%)'
            : 'blur(20px)',
          WebkitBackdropFilter: theme.isGlass
            ? 'blur(28px) saturate(210%)'
            : 'blur(20px)',
          boxShadow: theme.isGlass
            ? theme.isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.24), 0 14px 36px rgba(0, 0, 0, 0.55)'
              : 'inset 0 1px 0 rgba(255,255,255,0.95), 0 12px 32px rgba(15, 42, 40, 0.11)'
            : theme.isDark
            ? '0 10px 28px rgba(0, 0, 0, 0.45)'
            : '0 8px 24px rgba(28, 25, 23, 0.08)',
        } as object)
      : undefined;

  const webOrbBlur =
    Platform.OS === 'web' ? ({ filter: 'blur(64px)' } as object) : undefined;

  const webFabShadow =
    Platform.OS === 'web'
      ? ({
          boxShadow: `0 10px 22px ${
            theme.colorThemeId === 'emerald'
              ? 'rgba(15, 118, 110, 0.34)'
              : theme.colorThemeId === 'lavender'
              ? 'rgba(109, 40, 217, 0.34)'
              : 'rgba(228, 87, 53, 0.34)'
          }`,
        } as object)
      : undefined;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.root, { backgroundColor: theme.bg }]}
    >
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />

      {/* Top Sunset Apricot -> Soft Rose -> Cream Aurora Gradient */}
      <LinearGradient
        colors={[
          theme.auroraGradient[0],
          theme.auroraGradient[1],
          theme.isDark ? 'rgba(19, 17, 18, 0)' : 'rgba(250, 248, 245, 0)',
        ]}
        locations={[0, 0.42, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        pointerEvents="none"
        style={styles.auroraTopBackdrop}
      />

      {/* Liquid Glass Ambient Backdrop */}
      {theme.isGlass && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <LinearGradient
            colors={theme.bgGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              styles.orbTopLeft,
              webOrbBlur,
              {
                backgroundColor: theme.isDark
                  ? 'rgba(15, 118, 110, 0.34)'
                  : 'rgba(16, 185, 129, 0.22)',
              },
            ]}
          />
          <View
            style={[
              styles.orbMidRight,
              webOrbBlur,
              {
                backgroundColor: theme.isDark
                  ? 'rgba(14, 165, 233, 0.24)'
                  : 'rgba(56, 189, 248, 0.22)',
              },
            ]}
          />
          <View
            style={[
              styles.orbBottomLeft,
              webOrbBlur,
              {
                backgroundColor: theme.isDark
                  ? 'rgba(245, 158, 11, 0.16)'
                  : 'rgba(245, 158, 11, 0.18)',
              },
            ]}
          />
        </View>
      )}

      <View style={[styles.mobileShell, { maxWidth: isWideAuth ? 880 : 440 }]}>
        {/* Top Floating Editorial Header */}
        <View
          style={[
            styles.header,
            isWideAuth && styles.centeredBarMax,
            { backgroundColor: 'transparent' },
          ]}
        >
          <View style={styles.brandRow}>
            <KoraLogo size={30} color={theme.brand} />
            <View style={{ flexShrink: 1 }}>
              <Text style={[styles.wordmark, { color: theme.ink }]}>
                kora
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.tagline, { color: theme.textSecondary }]}
              >
                {subtitleText}
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            {/* External Streak Pill (taps into Insights) */}
            <Pressable
              onPress={() => {
                setAccountView('insights');
                setTab('account');
              }}
              accessibilityLabel={dict.dayStreak(overallStreak)}
              style={({ pressed }) => [
                styles.headerStreakPill,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  backgroundColor: theme.isDark
                    ? 'rgba(255, 255, 255, 0.12)'
                    : 'rgba(255, 255, 255, 0.90)',
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                  opacity: pressed ? 0.86 : 1,
                },
                getPebbleShadowStyle(theme),
                glassCard,
              ]}
            >
              <Flame size={15} color={theme.amber} strokeWidth={2.4} />
              <Text style={[styles.headerStreakText, { color: theme.ink }]}>
                {overallStreak}
              </Text>
            </Pressable>

            {/* Rounded Tactile Notification Bell Orb */}
            <Pressable
              onPress={() => setNotifOpen(true)}
              accessibilityLabel={dict.notifTitle}
              style={({ pressed }) => [
                styles.headerIconBtn,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  backgroundColor: theme.isDark
                    ? 'rgba(255, 255, 255, 0.12)'
                    : 'rgba(255, 255, 255, 0.90)',
                  transform: [{ scale: pressed ? 0.93 : 1 }],
                  opacity: pressed ? 0.82 : 1,
                },
                getPebbleShadowStyle(theme),
                glassCard,
              ]}
            >
              <Bell size={18} color={theme.ink} strokeWidth={2} />
              {unreadNotifications > 0 && (
                <View
                  style={[
                    styles.bellBadge,
                    {
                      backgroundColor: theme.brand,
                      borderColor: theme.card,
                    },
                  ]}
                >
                  <Text style={styles.bellBadgeText}>
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>

        {/* Active Screen Stack (Underlay previous page + Sliding overlay incoming page) */}
        <View
          style={styles.screenWrap}
          onLayout={(e) => {
            const w = Math.round(e.nativeEvent.layout.width);
            if (w > 0 && w !== screenStageWidth) setScreenStageWidth(w);
          }}
        >
          {visitedTabs.map((key) => {
            const isActive = key === tab;
            const isLeaving = key === leavingTab;
            const isVisible = isActive || isLeaving;

            const screenNode =
              key === 'today' ? (
                <TodayScreen
                  onOpenHabitDetail={setDetailHabitId}
                  onOpenCreateHabit={openCreateModal}
                  onOpenQuickActions={(habit, slot) => setQuickAction({ habit, slot })}
                  onOpenHabitsLibrary={() => setTab('habits')}
                  onOpenPodDetail={(podId) => {
                    setSelectedPodId(podId);
                    setTab('discover');
                  }}
                />
              ) : key === 'habits' ? (
                <HabitsScreen
                  onOpenHabitDetail={setDetailHabitId}
                  onOpenQuickActions={(habit) => setQuickAction({ habit })}
                  onOpenCreateHabit={openCreateModal}
                />
              ) : key === 'discover' ? (
                selectedPodId ? (
                  <PodDetailScreen
                    podId={selectedPodId}
                    onBack={() => setSelectedPodId(null)}
                    onOpenHabitDetail={setDetailHabitId}
                  />
                ) : (
                  <DiscoverScreen
                    initialSubTab={discoverSubTab}
                    onCloneBlueprint={openCloneBlueprintModal}
                    onOpenAuth={() => {
                      setTab('account');
                      setAccountView('auth');
                    }}
                    onOpenPodDetail={setSelectedPodId}
                  />
                )
              ) : accountView === 'settings' ? (
                <SettingsScreen onBack={() => setAccountView('profile')} />
              ) : accountView === 'insights' ? (
                <InsightsScreen
                  onBack={() => setAccountView('profile')}
                  onOpenHabitDetail={setDetailHabitId}
                  onOpenDayDetail={setDayDetailKey}
                />
              ) : accountView === 'podDetail' && accountPodId ? (
                <PodDetailScreen
                  podId={accountPodId}
                  backLabel={dict.backToAccount}
                  onBack={() => {
                    setAccountPodId(null);
                    setAccountView('profile');
                  }}
                  onOpenHabitDetail={setDetailHabitId}
                />
              ) : accountView === 'auth' ? (
                <AuthScreen onBack={() => setAccountView('profile')} />
              ) : (
                <AccountScreen
                  onOpenSettings={() => setAccountView('settings')}
                  onOpenInsights={() => setAccountView('insights')}
                  onOpenAuth={() => setAccountView('auth')}
                  onOpenPodDetail={(podId) => {
                    setAccountPodId(podId);
                    setAccountView('podDetail');
                  }}
                  onOpenDiscoverPods={() => {
                    setDiscoverSubTab('pods');
                    setSelectedPodId(null);
                    setTab('discover');
                  }}
                />
              );

            return (
              <Animated.View
                key={key}
                pointerEvents={isActive ? 'auto' : 'none'}
                style={[
                  StyleSheet.absoluteFill,
                  styles.screenLayer,
                  !isVisible && styles.screenLayerHidden,
                  isActive
                    ? {
                        zIndex: 2,
                        backgroundColor: theme.isGlass ? 'transparent' : theme.bg,
                        transform: [{ translateX: screenSlideX }],
                      }
                    : isLeaving
                    ? {
                        zIndex: 1,
                        backgroundColor: theme.isGlass ? 'transparent' : theme.bg,
                        opacity: underScreenOpacity,
                        transform: [{ scale: underScreenScale }],
                      }
                    : { zIndex: 0 },
                ]}
              >
                {!theme.isGlass && (
                  <LinearGradient
                    colors={[
                      theme.auroraGradient[0],
                      theme.auroraGradient[1],
                      theme.isDark ? 'rgba(14, 12, 13, 0)' : 'rgba(250, 248, 245, 0)',
                    ]}
                    locations={[0, 0.42, 1]}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 1 }}
                    pointerEvents="none"
                    style={[styles.auroraTopBackdrop, { top: -64 }]}
                  />
                )}
                {screenNode}
              </Animated.View>
            );
          })}
        </View>

        {/* Asymmetric Split-Island Navigation Dock */}
        <View
          pointerEvents="box-none"
          style={[
            styles.navOuter,
            isWideAuth && styles.navOuterWide,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          <View style={styles.splitDockRow} pointerEvents="box-none">
            {/* Left Floating Charcoal Dock (4 Tabs, Active Expands to Crisp Ivory Pill) */}
            <View style={styles.navDockWrap}>
              <View
                pointerEvents="none"
                style={[
                  styles.navPillBg,
                  {
                    backgroundColor: theme.navBg,
                  },
                  Platform.OS !== 'web' && styles.navPillShadowNative,
                  webGlassStyle,
                ]}
              />

              <View style={styles.navRow}>
                {navSliderReady && (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.navSlidingPill,
                      {
                        left: navPillX,
                        width: navPillW,
                        backgroundColor: '#FFFFFF',
                      },
                    ]}
                  />
                )}
                {(
                  [
                    { key: 'today', label: dict.navToday, Icon: Calendar },
                    { key: 'habits', label: dict.navHabits, Icon: ListChecks },
                    { key: 'discover', label: dict.navDiscover, Icon: Compass },
                    { key: 'account', label: dict.navAccount, Icon: null },
                  ] as const
                ).map((item) => {
                  const isActive = tab === item.key;
                  const onPressTab = () => {
                    if (item.key === 'discover') setSelectedPodId(null);
                    if (item.key === 'account') setAccountView('profile');
                    setTab(item.key);
                  };

                  return (
                    <Pressable
                      key={item.key}
                      onLayout={(e) => handleNavItemLayout(item.key, e)}
                      onPress={onPressTab}
                      accessibilityLabel={item.label}
                      style={({ pressed }) => [
                        isActive ? styles.navPillActiveWrap : styles.navCircleIdle,
                        WEB_EASE_TRANSITION,
                        Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                        !isActive && pressed && { backgroundColor: 'rgba(255,255,255,0.12)' },
                        { opacity: pressed ? 0.85 : 1, zIndex: 2 },
                      ]}
                    >
                      {isActive ? (
                        <View
                          style={[
                            styles.navPillActiveInner,
                            {
                              backgroundColor: !navSliderReady ? '#FFFFFF' : 'transparent',
                            },
                          ]}
                        >
                          {item.Icon ? (
                            <item.Icon size={17} color={theme.brand} strokeWidth={2.3} />
                          ) : (
                            <KoraAvatar
                              size={19}
                              avatarUrl={state.profile.avatarUrl}
                              name={state.profile.name}
                              theme={theme}
                              borderColor={theme.brand}
                              borderWidth={1.5}
                            />
                          )}
                          <Text
                            numberOfLines={1}
                            style={[styles.navPillActiveLabel, { color: '#1C1917' }]}
                          >
                            {item.label}
                          </Text>
                        </View>
                      ) : item.Icon ? (
                        <item.Icon
                          size={19}
                          color="rgba(255, 255, 255, 0.68)"
                          strokeWidth={1.9}
                        />
                      ) : (
                        <KoraAvatar
                          size={22}
                          avatarUrl={state.profile.avatarUrl}
                          name={state.profile.name}
                          theme={theme}
                          borderColor="rgba(255, 255, 255, 0.28)"
                          borderWidth={1.2}
                        />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Right Detached Tactile Coral Orb (+) */}
            <Pressable
              onPress={openCreateModal}
              accessibilityLabel={dict.newHabit}
              style={({ pressed }) => [
                styles.fabOuterOrb,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  transform: [{ scale: pressed ? 0.92 : 1 }],
                },
                Platform.OS !== 'web' && styles.fabShadowNative,
                webFabShadow,
              ]}
            >
              <LinearGradient
                colors={theme.brandGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.fabGradient}
              >
                <Plus size={24} color="#FFFFFF" strokeWidth={2.6} />
              </LinearGradient>
            </Pressable>
          </View>
        </View>

        {/* Modals & Celebrations */}
        <HabitDetailModal
          habitId={detailHabitId}
          onClose={() => setDetailHabitId(null)}
          onEdit={openEditModal}
          onRequestRest={(habit) => {
            setDetailHabitId(null);
            setCarePrompt({ mode: 'rest', habit, reopenDetailId: habit.id });
          }}
        />

        <DayDetailModal
          dateKey={dayDetailKey}
          onClose={() => setDayDetailKey(null)}
          onOpenInToday={(key) => {
            setSelectedDateKey(key);
            setTab('today');
          }}
        />

        <HabitEditorModal
          visible={editorOpen}
          editHabitId={editHabitId}
          initialBlueprint={cloneBlueprint}
          onClose={() => {
            setEditorOpen(false);
            setCloneBlueprint(null);
          }}
        />

        <HabitQuickActionsModal
          habit={quickAction?.habit ?? null}
          slot={quickAction?.slot}
          onClose={() => setQuickAction(null)}
          onEdit={openEditModal}
          onRequestDelete={(habit) => setCarePrompt({ mode: 'delete', habit })}
          onRequestRest={(habit) => setCarePrompt({ mode: 'rest', habit })}
        />

        <HabitCareModal
          visible={!!carePrompt}
          mode={carePrompt?.mode ?? 'delete'}
          habit={carePrompt?.habit ?? null}
          onClose={(didConfirm) => {
            const reopenId = !didConfirm ? carePrompt?.reopenDetailId : undefined;
            setCarePrompt(null);
            if (reopenId) {
              setDetailHabitId(reopenId);
            }
          }}
        />

        <NotificationsModal
          visible={notifOpen}
          onClose={() => setNotifOpen(false)}
        />

        <AccountPromptModal
          onOpenAuth={() => {
            setTab('account');
            setAccountView('auth');
          }}
        />

        <CloudSyncChoiceModal />

        <CelebrationOverlay />

        {/* Toast */}
        {(showQuickUndo || toastMessage) && (
          <View
            pointerEvents={showQuickUndo ? 'box-none' : 'none'}
            style={[
              styles.toast,
              showQuickUndo && styles.undoToast,
              {
                bottom:
                  Math.max(insets.bottom, 16) +
                  (showQuickUndo && celebration?.kind === 'habit' ? 174 : 86),
              },
            ]}
          >
            <Text accessibilityLiveRegion="polite" role="status" style={styles.toastText}>
              {showQuickUndo ? dict.quickCompletion(quickCompletionName) : toastMessage}
            </Text>
            {showQuickUndo && (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setUndoFocused(false);
                  undoQuickCompletion();
                }}
                onFocus={() => setUndoFocused(true)}
                onBlur={() => setUndoFocused(false)}
                style={({ pressed }) => [
                  styles.undoButton,
                  (pressed || undoFocused) && styles.undoButtonActive,
                ]}
              >
                <Text style={styles.undoLabel}>{dict.undoCompletion}</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular: require('./assets/fonts/PlusJakartaSans_400Regular.ttf'),
    PlusJakartaSans_500Medium: require('./assets/fonts/PlusJakartaSans_500Medium.ttf'),
    PlusJakartaSans_600SemiBold: require('./assets/fonts/PlusJakartaSans_600SemiBold.ttf'),
    PlusJakartaSans_700Bold: require('./assets/fonts/PlusJakartaSans_700Bold.ttf'),
    PlusJakartaSans_800ExtraBold: require('./assets/fonts/PlusJakartaSans_800ExtraBold.ttf'),
  });
  const [fontTimedOut, setFontTimedOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setFontTimedOut(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  if (!fontsLoaded && !fontError && !fontTimedOut) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="small" color="#0F766E" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <KoraProvider>
        <KoraShell />
      </KoraProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    backgroundColor: '#FAF7F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  root: {
    flex: 1,
    alignItems: 'center',
    overflow: 'hidden',
  },
  auroraTopBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 460,
  },
  orbTopLeft: {
    position: 'absolute',
    top: -60,
    left: -50,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  orbMidRight: {
    position: 'absolute',
    top: '36%',
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: 40,
    left: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  mobileShell: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
  },
  centeredBarMax: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flexShrink: 1,
  },
  headerStreakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 40,
    paddingHorizontal: 13,
    borderRadius: 999,
  },
  headerStreakText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  wordmark: {
    fontFamily: FONTS.bold,
    fontSize: 17,
    letterSpacing: -0.4,
    lineHeight: 19,
  },
  tagline: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  headerAvatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  headerAvatarInitial: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  bellBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 9,
    fontVariant: ['tabular-nums'],
  },
  softShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  screenWrap: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  screenLayer: {
    overflow: 'hidden',
  },
  screenLayerHidden: {
    display: 'none',
  },
  navOuter: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 0,
  },
  navOuterWide: {
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
    left: undefined,
    right: undefined,
  },
  splitDockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navDockWrap: {
    flex: 1,
    position: 'relative',
    height: 60,
    justifyContent: 'center',
  },
  navPillBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 999,
    overflow: 'hidden',
  },
  navPillShadowNative: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    height: 60,
    gap: 4,
    position: 'relative',
  },
  navSlidingPill: {
    position: 'absolute',
    top: 8,
    height: 44,
    borderRadius: 22,
    zIndex: 1,
  },
  navCircleIdle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navPillActiveWrap: {
    flex: 1,
    maxWidth: 140,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  navPillActiveInner: {
    flex: 1,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 22,
  },
  navPillActiveLabel: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 12,
    flexShrink: 1,
  },
  fabOuterOrb: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabShadowNative: {
    shadowColor: '#E45735',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 8,
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '90%',
    backgroundColor: 'rgba(24, 24, 27, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 16,
    zIndex: 95,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.26,
    shadowRadius: 14,
    elevation: 8,
  },
  toastText: {
    color: '#FAFAFA',
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    textAlign: 'center',
    flexShrink: 1,
  },
  undoToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
    paddingRight: 4,
  },
  undoButton: {
    minHeight: 44,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  undoButtonActive: {
    borderColor: '#A7F3D0',
  },
  undoLabel: {
    color: '#A7F3D0',
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
});

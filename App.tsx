import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
  ListChecks,
  Plus,
} from 'lucide-react-native';

import { KoraProvider, useKora } from './src/store/useKoraStore';
import { initPwaInstallListener } from './src/lib/pwa';
import { FONTS, getGlassCardStyle, WEB_EASE_TRANSITION } from './src/theme/tokens';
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
  } = useKora();

  const insets = useSafeAreaInsets();
  const dict = getDict(state.settings.language);
  const glassCard = getGlassCardStyle(theme);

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
          boxShadow: '0 8px 18px rgba(15, 118, 110, 0.34)',
        } as object)
      : undefined;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.root, { backgroundColor: theme.bg }]}
    >
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />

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
        {/* Top Header */}
        <View
          style={[
            styles.header,
            isWideAuth && styles.centeredBarMax,
            { backgroundColor: theme.isGlass ? 'transparent' : theme.bg },
          ]}
        >
          <View style={styles.brandGroup}>
            <KoraLogo size={30} />
            <View style={{ flexShrink: 1 }}>
              <Text style={[styles.wordmark, { color: theme.textPrimary }]}>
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
            {/* Notification Bell on Header */}
            <Pressable
              onPress={() => setNotifOpen(true)}
              accessibilityLabel={dict.notifTitle}
              style={({ pressed }) => [
                styles.headerIconBtn,
                WEB_EASE_TRANSITION,
                {
                  backgroundColor: theme.card,
                  opacity: pressed ? 0.75 : 1,
                },
                !theme.isDark && !theme.isGlass && styles.softShadow,
                glassCard,
              ]}
            >
              <Bell size={17} color={theme.textSecondary} strokeWidth={2} />
              {unreadNotifications > 0 && (
                <View
                  style={[
                    styles.bellBadge,
                    {
                      backgroundColor: theme.amber,
                      borderColor: theme.isGlass ? theme.bg : theme.card,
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

        {/* Active Screen */}
        <View style={styles.screenWrap}>
          {tab === 'today' && (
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
          )}
          {tab === 'habits' && (
            <HabitsScreen
              onOpenHabitDetail={setDetailHabitId}
              onOpenQuickActions={(habit) => setQuickAction({ habit })}
              onOpenCreateHabit={openCreateModal}
            />
          )}
          {tab === 'discover' &&
            (selectedPodId ? (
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
            ))}
          {tab === 'account' &&
            (accountView === 'settings' ? (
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
            ))}
        </View>

        {/* Clean 5-Item Floating Glass Footer Navigation */}
        <View
          pointerEvents="box-none"
          style={[
            styles.navOuter,
            isWideAuth && styles.navOuterWide,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          <View style={styles.navShell}>
            {/* Clipped rounded pill surface behind nav items — zero square artifacts */}
            <View
              pointerEvents="none"
              style={[
                styles.navPillBg,
                {
                  backgroundColor: theme.isGlass
                    ? theme.navBg
                    : Platform.OS === 'web'
                    ? theme.isDark
                      ? 'rgba(22, 28, 36, 0.86)'
                      : 'rgba(255, 253, 249, 0.88)'
                    : theme.navBg,
                  borderColor: theme.isGlass
                    ? theme.glassBorder
                    : theme.isDark
                    ? 'rgba(255,255,255,0.08)'
                    : 'rgba(120,113,108,0.12)',
                },
                Platform.OS !== 'web' && styles.navPillShadowNative,
                webGlassStyle,
              ]}
            >
              {Platform.OS !== 'web' && (
                <BlurView
                  intensity={Platform.OS === 'ios' ? 60 : 85}
                  tint={theme.isDark ? 'dark' : 'light'}
                  style={StyleSheet.absoluteFill}
                />
              )}
            </View>

            {/* Symmetrical 5 Nav Items: 2 Left · Center + · 2 Right */}
            <View style={styles.navRow}>
              <Pressable
                onPress={() => setTab('today')}
                style={({ pressed }) => [
                  styles.navTab,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Calendar
                  size={19}
                  color={tab === 'today' ? theme.brand : theme.textSecondary}
                  strokeWidth={tab === 'today' ? 2.3 : 1.9}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.navLabel,
                    {
                      color:
                        tab === 'today' ? theme.brand : theme.textSecondary,
                    },
                  ]}
                >
                  {dict.navToday}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setTab('habits')}
                style={({ pressed }) => [
                  styles.navTab,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <ListChecks
                  size={19}
                  color={tab === 'habits' ? theme.brand : theme.textSecondary}
                  strokeWidth={tab === 'habits' ? 2.3 : 1.9}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.navLabel,
                    {
                      color:
                        tab === 'habits' ? theme.brand : theme.textSecondary,
                    },
                  ]}
                >
                  {dict.navHabits}
                </Text>
              </Pressable>

              {/* Center Floating + Action */}
              <View style={styles.fabSlot}>
                <Pressable
                  onPress={openCreateModal}
                  accessibilityLabel={dict.newHabit}
                  style={({ pressed }) => [
                    styles.fabButton,
                    Platform.OS !== 'web' && styles.fabShadowNative,
                    webFabShadow,
                    { transform: [{ scale: pressed ? 0.94 : 1 }] },
                  ]}
                >
                  <LinearGradient
                    colors={['#0F766E', '#10B981']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.fabGradient}
                  >
                    <Plus size={25} color="#FFFFFF" strokeWidth={2.5} />
                  </LinearGradient>
                </Pressable>
              </View>

              <Pressable
                onPress={() => {
                  setSelectedPodId(null);
                  setTab('discover');
                }}
                style={({ pressed }) => [
                  styles.navTab,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Compass
                  size={19}
                  color={tab === 'discover' ? theme.brand : theme.textSecondary}
                  strokeWidth={tab === 'discover' ? 2.3 : 1.9}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.navLabel,
                    {
                      color:
                        tab === 'discover' ? theme.brand : theme.textSecondary,
                    },
                  ]}
                >
                  {dict.navDiscover}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setTab('account');
                  setAccountView('profile');
                }}
                style={({ pressed }) => [
                  styles.navTab,
                  WEB_EASE_TRANSITION,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <KoraAvatar
                  size={21}
                  avatarUrl={state.profile.avatarUrl}
                  name={state.profile.name}
                  theme={theme}
                  borderColor={tab === 'account' ? theme.brand : theme.lineMuted}
                  borderWidth={tab === 'account' ? 1.5 : 1}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.navLabel,
                    {
                      color:
                        tab === 'account' ? theme.brand : theme.textSecondary,
                    },
                  ]}
                >
                  {dict.navAccount}
                </Text>
              </Pressable>
            </View>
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
    paddingTop: 8,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  wordmark: {
    fontFamily: FONTS.bold,
    fontSize: 20,
    letterSpacing: -0.4,
    lineHeight: 22,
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
    width: 36,
    height: 36,
    borderRadius: 12,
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
  navShell: {
    position: 'relative',
    height: 62,
    justifyContent: 'center',
  },
  navPillBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 28,
    borderWidth: 1,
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
    paddingHorizontal: 8,
    height: 62,
  },
  navTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    gap: 3,
  },
  navLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 10,
  },
  fabSlot: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabButton: {
    width: 52,
    height: 52,
    borderRadius: 18,
    marginTop: -22,
    overflow: 'hidden',
  },
  fabShadowNative: {
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.34,
    shadowRadius: 14,
    elevation: 8,
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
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

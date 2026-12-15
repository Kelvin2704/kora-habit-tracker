import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import {
  BarChart3,
  Calendar,
  Moon,
  Plus,
  Settings,
  Sun,
} from 'lucide-react-native';

import { KoraProvider, useKora } from './src/store/useKoraStore';
import { FONTS } from './src/theme/tokens';
import { getDict } from './src/i18n/translations';
import { Habit, TabKey } from './src/types/habit';
import { KoraLogo } from './src/components/KoraLogo';
import { TodayScreen } from './src/screens/TodayScreen';
import { InsightsScreen } from './src/screens/InsightsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { HabitDetailModal } from './src/components/HabitDetailModal';
import { DayDetailModal } from './src/components/DayDetailModal';
import { HabitEditorModal } from './src/components/HabitEditorModal';
import { HabitQuickActionsModal } from './src/components/HabitQuickActionsModal';
import { CelebrationOverlay } from './src/components/CelebrationOverlay';

const KoraShell: React.FC = () => {
  const {
    state,
    theme,
    toggleTheme,
    setSelectedDateKey,
    toastMessage,
  } = useKora();

  const insets = useSafeAreaInsets();
  const dict = getDict(state.settings.language);

  const [tab, setTab] = useState<TabKey>('today');
  const [detailHabitId, setDetailHabitId] = useState<string | null>(null);
  const [dayDetailKey, setDayDetailKey] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editHabitId, setEditHabitId] = useState<string | null>(null);
  const [quickActionHabit, setQuickActionHabit] = useState<Habit | null>(null);

  const openCreateModal = () => {
    setEditHabitId(null);
    setEditorOpen(true);
  };

  const openEditModal = (habitId: string) => {
    setEditHabitId(habitId);
    setEditorOpen(true);
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.root, { backgroundColor: theme.bg }]}
    >
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <View style={styles.mobileShell}>
      {/* Top Header */}
      <View style={[styles.header, { backgroundColor: theme.bg }]}>
        <View style={styles.brandGroup}>
          <KoraLogo size={30} />
          <View>
            <Text style={[styles.wordmark, { color: theme.textPrimary }]}>
              kora
            </Text>
            <Text style={[styles.tagline, { color: theme.textSecondary }]}>
              {dict.tagline}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={toggleTheme}
          style={({ pressed }) => [
            styles.themeBtn,
            {
              backgroundColor: theme.card,
              opacity: pressed ? 0.75 : 1,
            },
            !theme.isDark && styles.softShadow,
          ]}
        >
          {theme.isDark ? (
            <Sun size={18} color={theme.textSecondary} strokeWidth={2} />
          ) : (
            <Moon size={18} color={theme.textSecondary} strokeWidth={2} />
          )}
        </Pressable>
      </View>

      {/* Active Screen */}
      <View style={styles.screenWrap}>
        {tab === 'today' && (
          <TodayScreen
            onOpenHabitDetail={setDetailHabitId}
            onOpenCreateHabit={openCreateModal}
            onOpenQuickActions={setQuickActionHabit}
          />
        )}
        {tab === 'insights' && (
          <InsightsScreen
            onOpenHabitDetail={setDetailHabitId}
            onOpenDayDetail={setDayDetailKey}
          />
        )}
        {tab === 'settings' && <SettingsScreen />}
      </View>

      {/* Glassmorphic Bottom Navigation Bar */}
      <View
        pointerEvents="box-none"
        style={[
          styles.navOuter,
          { paddingBottom: Math.max(insets.bottom, 14) },
        ]}
      >
        <View style={styles.navPillShadow}>
          <BlurView
            intensity={Platform.OS === 'ios' ? 65 : 90}
            tint={theme.isDark ? 'dark' : 'light'}
            style={[
              styles.navBar,
              {
                backgroundColor: theme.navBg,
                borderColor: theme.isDark
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(120,113,108,0.12)',
              },
            ]}
          >
            <Pressable
              onPress={() => setTab('today')}
              style={styles.navTab}
            >
              <Calendar
                size={20}
                color={tab === 'today' ? theme.brand : theme.textSecondary}
                strokeWidth={tab === 'today' ? 2.3 : 1.9}
              />
              <Text
                style={[
                  styles.navLabel,
                  { color: tab === 'today' ? theme.brand : theme.textSecondary },
                ]}
              >
                {dict.navToday}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setTab('insights')}
              style={styles.navTab}
            >
              <BarChart3
                size={20}
                color={tab === 'insights' ? theme.brand : theme.textSecondary}
                strokeWidth={tab === 'insights' ? 2.3 : 1.9}
              />
              <Text
                style={[
                  styles.navLabel,
                  {
                    color:
                      tab === 'insights' ? theme.brand : theme.textSecondary,
                  },
                ]}
              >
                {dict.navInsights}
              </Text>
            </Pressable>

            {/* Floating + Button */}
            <View style={styles.fabSlot}>
              <Pressable
                onPress={openCreateModal}
                style={({ pressed }) => [
                  styles.fabWrap,
                  { transform: [{ scale: pressed ? 0.94 : 1 }] },
                ]}
              >
                <LinearGradient
                  colors={['#0F766E', '#10B981']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.fabGradient}
                >
                  <Plus size={26} color="#FFFFFF" strokeWidth={2.5} />
                </LinearGradient>
              </Pressable>
            </View>

            <Pressable
              onPress={() => setTab('settings')}
              style={styles.navTab}
            >
              <Settings
                size={20}
                color={tab === 'settings' ? theme.brand : theme.textSecondary}
                strokeWidth={tab === 'settings' ? 2.3 : 1.9}
              />
              <Text
                style={[
                  styles.navLabel,
                  {
                    color:
                      tab === 'settings' ? theme.brand : theme.textSecondary,
                  },
                ]}
              >
                {dict.navSettings}
              </Text>
            </Pressable>
          </BlurView>
        </View>
      </View>

      {/* Modals & Celebrations */}
      <HabitDetailModal
        habitId={detailHabitId}
        onClose={() => setDetailHabitId(null)}
        onEdit={openEditModal}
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
        onClose={() => setEditorOpen(false)}
      />

      <HabitQuickActionsModal
        habit={quickActionHabit}
        onClose={() => setQuickActionHabit(null)}
        onEdit={openEditModal}
      />

      <CelebrationOverlay />

      {/* Toast */}
      {toastMessage && (
        <View
          pointerEvents="none"
          style={[
            styles.toast,
            { bottom: Math.max(insets.bottom, 16) + 86 },
          ]}
        >
          <Text style={styles.toastText}>{toastMessage}</Text>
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
  },
  mobileShell: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  themeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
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
  navPillShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  navBar: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'visible',
  },
  navTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  navLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
  },
  fabSlot: {
    paddingHorizontal: 6,
    marginTop: -28,
  },
  fabWrap: {
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  fabGradient: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: '#1C1917',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  toastText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semiBold,
    fontSize: 13,
  },
});

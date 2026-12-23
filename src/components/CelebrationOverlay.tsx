import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora, useKoraToast } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getBlurBackdropStyle,
  getOutlinedBrandStyle,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { MoodLevel } from '../types/habit';
import { computeKoraMilestones } from '../utils/milestones';
import {
  FullDaySunburstGraphic,
  HEX_TONE_PALETTE,
  HexBadgeGraphic,
  MedalCompleteGraphic,
  StreakFlameGraphic,
} from './CelebrationGraphics';
import { ConnectedStreakStrip } from './ConnectedStreakStrip';

const CONFETTI_COLORS = ['#FF7A1A', '#10B981', '#F59E0B', '#38BDF8', '#FB7185', '#A855F7'];

const ConfettiBurst: React.FC<{ count: number; triggerKey: number }> = ({
  count,
  triggerKey,
}) => {
  const { width, height } = Dimensions.get('window');
  const anims = useMemo(
    () =>
      Array.from({ length: count }).map((_, idx) => ({
        progress: new Animated.Value(0),
        angle: (idx / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4,
        dist: 78 + Math.random() * 145,
        size: 6 + Math.random() * 5,
        color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
        isCircle: idx % 3 === 0,
      })),
    [count, triggerKey]
  );

  useEffect(() => {
    const running = Animated.parallel(
      anims.map((p) =>
        Animated.timing(p.progress, {
          toValue: 1,
          duration: 1150 + Math.random() * 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      )
    );
    running.start();
    return () => running.stop();
  }, [anims]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {anims.map((p, i) => {
        const dx = Math.cos(p.angle) * p.dist;
        const dy = Math.sin(p.angle) * p.dist + 70;
        const translateX = p.progress.interpolate({ inputRange: [0, 1], outputRange: [0, dx] });
        const translateY = p.progress.interpolate({
          inputRange: [0, 0.3, 1],
          outputRange: [0, dy * 0.25 - 32, dy],
        });
        const opacity = p.progress.interpolate({ inputRange: [0, 0.72, 1], outputRange: [1, 1, 0] });
        const rotate = p.progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '320deg'] });

        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: width / 2,
              top: height * 0.4,
              width: p.size,
              height: p.isCircle ? p.size : p.size * 0.55,
              borderRadius: p.isCircle ? p.size / 2 : 2,
              backgroundColor: p.color,
              opacity,
              transform: [{ translateX }, { translateY }, { rotate }],
            }}
          />
        );
      })}
    </View>
  );
};

const SunburstGlowBackdrop: React.FC<{ color: string }> = ({ color }) => (
  <Svg width={240} height={190} viewBox="0 0 240 190" fill="none" style={styles.sunburstSvg}>
    <Defs>
      <RadialGradient id="badgeSpotAura" cx="50%" cy="54%" r="50%">
        <Stop offset="0%" stopColor={color} stopOpacity={0.28} />
        <Stop offset="65%" stopColor={color} stopOpacity={0.07} />
        <Stop offset="100%" stopColor={color} stopOpacity={0} />
      </RadialGradient>
    </Defs>
    <Circle cx={120} cy={104} r={90} fill="url(#badgeSpotAura)" />
    <Path d="M120 104L74 12H98L120 104Z" fill={color} fillOpacity={0.08} />
    <Path d="M120 104L142 12H166L120 104Z" fill={color} fillOpacity={0.08} />
    <Path d="M120 104L22 52L34 32L120 104Z" fill={color} fillOpacity={0.08} />
    <Path d="M120 104L206 32L218 52L120 104Z" fill={color} fillOpacity={0.08} />
    <Path d="M120 104L12 104V82L120 104Z" fill={color} fillOpacity={0.07} />
    <Path d="M120 104L228 82V104L120 104Z" fill={color} fillOpacity={0.07} />
  </Svg>
);

interface CelebrationOverlayProps {
  onViewBadge?: (badgeId: string) => void;
}

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  onViewBadge,
}) => {
  const { quickCompletionName, undoQuickCompletion } = useKoraToast();
  const {
    state,
    theme,
    selectedDateKey,
    celebration,
    dismissCelebration,
    getDayStats,
    getOverallStreak,
    getHabitBestStreak,
    myPods,
    logHabitMoodNote,
  } = useKora();
  const lang = state.settings.language;
  const dict = getDict(lang);

  const [selectedMood, setSelectedMood] = useState<MoodLevel | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [interacted, setInteracted] = useState(false);

  const cardAnim = useRef(new Animated.Value(0)).current;
  const dotAnims = useRef(Array.from({ length: 7 }, () => new Animated.Value(1))).current;
  const triggerRef = useRef(0);

  useEffect(() => {
    if (!celebration) return;
    triggerRef.current += 1;
    setSelectedMood(null);
    setNoteDraft('');
    setInteracted(false);

    cardAnim.setValue(0);
    Animated.spring(cardAnim, {
      toValue: 1,
      useNativeDriver: true,
      damping: 16,
      stiffness: 210,
    }).start();

    if (celebration.kind === 'streak') {
      dotAnims.forEach((v) => v.setValue(0.45));
      const stagger = Animated.stagger(
        60,
        dotAnims.map((v) =>
          Animated.spring(v, {
            toValue: 1,
            damping: 12,
            stiffness: 240,
            useNativeDriver: true,
          })
        )
      );
      stagger.start();
      return () => stagger.stop();
    }
  }, [celebration, cardAnim, dotAnims]);

  useEffect(() => {
    if (celebration?.kind !== 'habit' || interacted) return;
    const timer = setTimeout(() => {
      Animated.timing(cardAnim, {
        toValue: 0,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(() => dismissCelebration());
    }, 2800);
    return () => clearTimeout(timer);
  }, [celebration, interacted, cardAnim, dismissCelebration]);

  const handleContinueAndSaveMood = () => {
    if (selectedMood) {
      logHabitMoodNote(
        selectedDateKey,
        selectedMood,
        noteDraft,
        celebration?.habit?.id
      );
    }
    dismissCelebration();
  };

  const renderMoodCheckinBlock = () => {
    const moods: { id: MoodLevel; emoji: string; label: string }[] = [
      { id: 'energized', emoji: '⚡', label: dict.moodEnergized },
      { id: 'calm', emoji: '🌿', label: dict.moodCalm },
      { id: 'tired', emoji: '😮‍💨', label: dict.moodTired },
    ];
    return (
      <View style={styles.moodBox}>
        <Text style={[styles.moodPrompt, { color: theme.textSecondary }]}>
          {dict.moodCheckinPrompt}
        </Text>
        <View style={styles.moodPillsRow}>
          {moods.map((m) => {
            const active = selectedMood === m.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => {
                  setInteracted(true);
                  setSelectedMood(m.id);
                }}
                style={({ pressed }) => [
                  styles.moodChip,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  active
                    ? getOutlinedBrandStyle(theme)
                    : {
                        backgroundColor: theme.surfaceSubtle,
                        borderWidth: 1.25,
                        borderColor: 'transparent',
                      },
                  { opacity: pressed ? 0.78 : 1 },
                ]}
              >
                <Text style={styles.moodEmoji}>{m.emoji}</Text>
                <Text
                  style={[
                    styles.moodChipText,
                    { color: active ? theme.brand : theme.textSecondary },
                  ]}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {selectedMood && (
          <TextInput
            value={noteDraft}
            onFocus={() => setInteracted(true)}
            onChangeText={(txt) => {
              setInteracted(true);
              setNoteDraft(txt);
            }}
            placeholder={dict.moodNotePlaceholder}
            placeholderTextColor={theme.textSecondary}
            maxLength={90}
            style={[
              styles.moodNoteInput,
              {
                backgroundColor: theme.surfaceSubtle,
                color: theme.textPrimary,
              },
            ]}
          />
        )}
      </View>
    );
  };

  const badgeMilestone = useMemo(() => {
    if (celebration?.kind !== 'badge' || !celebration.badgeId) return null;
    const list = computeKoraMilestones({
      habits: state.habits,
      logs: state.logs,
      overallStreak: getOverallStreak(),
      podCount: myPods.length,
      getDayStats,
      getHabitBestStreak,
      dict,
      unlockedMilestones: state.unlockedMilestones,
      shieldUsedCount: state.streakShields?.protectedDates.length ?? 0,
      reflectionCount: Object.keys(state.dailyReflections ?? {}).length,
    });
    return list.find((m) => m.id === celebration.badgeId) ?? null;
  }, [
    celebration,
    state.habits,
    state.logs,
    state.unlockedMilestones,
    myPods.length,
    getOverallStreak,
    getDayStats,
    getHabitBestStreak,
    dict,
  ]);

  if (!celebration) return null;

  const scale = cardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.86, 1],
  });

  // 1. First-Time Badge Unlock Spotlight (Image 1 style)
  if (celebration.kind === 'badge' && badgeMilestone) {
    const palette = HEX_TONE_PALETTE[badgeMilestone.tone];

    return (
      <Modal
        visible
        transparent
        animationType="fade"
        onRequestClose={dismissCelebration}
      >
        <Pressable
          style={[styles.overlayBackdrop, getBlurBackdropStyle(theme.isDark)]}
          onPress={dismissCelebration}
        >
          <ConfettiBurst count={36} triggerKey={triggerRef.current} />
          <Animated.View
            style={[
              styles.badgeUnlockCard,
              {
                backgroundColor: theme.card,
                opacity: cardAnim,
                transform: [{ scale }],
              },
            ]}
          >
            <Pressable onPress={(e) => e.stopPropagation()} style={styles.overlayInner}>
              <View style={styles.sunburstStage}>
                <SunburstGlowBackdrop color={palette.faceTop} />
                <HexBadgeGraphic
                  valueLabel={badgeMilestone.valueLabel}
                  unitLabel={badgeMilestone.unitLabel}
                  tone={badgeMilestone.tone}
                  unlocked
                  isDark={theme.isDark}
                  size={108}
                />
              </View>

              <Text style={[styles.badgeCaptionName, { color: theme.textSecondary }]}>
                {badgeMilestone.title}
              </Text>

              <Text style={[styles.badgeUnlockHeadline, { color: theme.textPrimary }]}>
                {dict.badgeUnlockHeadline}
              </Text>
              <Text style={[styles.badgeUnlockSub, { color: theme.textSecondary }]}>
                {dict.badgeUnlockSub(state.profile.name)}
              </Text>

              <Pressable
                onPress={() => {
                  const id = badgeMilestone.id;
                  dismissCelebration();
                  setTimeout(() => onViewBadge?.(id), 80);
                }}
                style={({ pressed }) => [
                  styles.badgePrimaryBtn,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  {
                    backgroundColor: theme.ink,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgePrimaryText,
                    { color: theme.isDark ? '#1C1917' : '#FFFFFF' },
                  ]}
                >
                  {dict.badgeUnlockViewBtn}
                </Text>
              </Pressable>

              <Pressable
                onPress={dismissCelebration}
                style={({ pressed }) => [
                  styles.badgeGhostBtn,
                  { opacity: pressed ? 0.65 : 1 },
                ]}
              >
                <Text style={[styles.badgeGhostText, { color: theme.textSecondary }]}>
                  {dict.badgeUnlockHomeBtn}
                </Text>
              </Pressable>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>
    );
  }

  // 2. Single Habit / Slot Completion Medal Celebration (Image 3 style)
  if (celebration.kind === 'habit' && celebration.habit) {
    const habit = celebration.habit;
    const habitDisplayName = celebration.slotTime
      ? `${habit.name} · ${celebration.slotTime}`
      : habit.name;
    const cheerList = dict.cheers(state.profile.name);
    const cheer = cheerList[triggerRef.current % cheerList.length];
    const canUndoHere = quickCompletionName === habit.name;

    return (
      <Modal
        visible
        transparent
        animationType="fade"
        onRequestClose={dismissCelebration}
      >
        <Pressable
          style={[styles.overlayBackdrop, getBlurBackdropStyle(theme.isDark)]}
          onPress={dismissCelebration}
        >
          <ConfettiBurst count={30} triggerKey={triggerRef.current} />
          <Animated.View
            style={[
              styles.habitCard,
              {
                backgroundColor: theme.card,
                opacity: cardAnim,
                transform: [{ scale }],
              },
            ]}
          >
            <Pressable onPress={(e) => e.stopPropagation()} style={styles.overlayInner}>
              <View
                style={[
                  BADGE_XS,
                  styles.habitTopPill,
                  { backgroundColor: 'rgba(16, 185, 129, 0.14)' },
                ]}
              >
                <Text style={[BADGE_XS_TEXT, { color: '#059669' }]}>
                  {dict.habitPlusOneBadge(celebration.habitStreak ?? 1)}
                </Text>
              </View>

              <MedalCompleteGraphic size={126} />

              <Text style={[styles.habitHeadline, { color: theme.textPrimary }]}>
                {cheer}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.habitSub, { color: theme.textSecondary }]}
              >
                {dict.habitDoneLine(habitDisplayName)}
              </Text>

              {renderMoodCheckinBlock()}

              <View style={styles.habitActionRow}>
                {canUndoHere && (
                  <Pressable
                    onPress={undoQuickCompletion}
                    style={({ pressed }) => [
                      styles.habitGhostBtn,
                      WEB_EASE_TRANSITION,
                      Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                      {
                        backgroundColor: theme.surfaceSubtle,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.habitGhostText, { color: theme.textPrimary }]}>
                      {dict.undoCompletion}
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={handleContinueAndSaveMood}
                  style={({ pressed }) => [
                    styles.habitPrimaryWrap,
                    canUndoHere ? { flex: 1 } : { minWidth: 164 },
                    { opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <LinearGradient
                    colors={theme.brandGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.habitPrimaryBtn}
                  >
                    <Text style={styles.habitPrimaryText}>{dict.habitContinueBtn}</Text>
                  </LinearGradient>
                </Pressable>
              </View>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>
    );
  }

  // 3. Full-Day or Streak Milestone Celebration (Image 4 Flame + Connected 7-Day Strip)
  const streakCount = celebration.streakCount ?? 1;
  const isFullDay = !!celebration.isFullDay;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismissCelebration}>
      <Pressable
        style={[styles.overlayBackdrop, getBlurBackdropStyle(theme.isDark)]}
        onPress={dismissCelebration}
      >
        <ConfettiBurst count={44} triggerKey={triggerRef.current} />
        <Animated.View
          style={[
            styles.overlayCard,
            {
              backgroundColor: theme.card,
              opacity: cardAnim,
              transform: [{ scale }],
            },
          ]}
        >
          <Pressable onPress={(e) => e.stopPropagation()} style={styles.overlayInner}>
            <View
              style={[
                BADGE_XS,
                styles.overlayBadge,
                { backgroundColor: isFullDay ? theme.brandLight : 'rgba(255, 122, 26, 0.14)' },
              ]}
            >
              <Text
                style={[
                  BADGE_XS_TEXT,
                  styles.overlayBadgeText,
                  { color: isFullDay ? theme.brand : '#EA580C' },
                ]}
              >
                {isFullDay ? dict.streakBadgeFull : dict.streakBadgeExt}
              </Text>
            </View>

            {isFullDay ? (
              <FullDaySunburstGraphic size={132} />
            ) : (
              <StreakFlameGraphic streakCount={streakCount} size={132} />
            )}

            <Text style={[styles.overlayHeadline, { color: theme.textPrimary }]}>
              {isFullDay
                ? dict.fullDayHeadline(state.profile.name)
                : dict.streakHeadline(streakCount, state.profile.name)}
            </Text>
            <Text style={[styles.overlaySub, { color: theme.textSecondary }]}>
              {isFullDay
                ? dict.streakSubFull(state.profile.name)
                : dict.streakSubExt(celebration.habitName ?? '', state.profile.name)}
            </Text>

            <View style={styles.streakStripWrap}>
              <ConnectedStreakStrip
                getDayStats={getDayStats}
                language={lang}
                theme={theme}
                dotAnims={dotAnims}
              />
            </View>

            {renderMoodCheckinBlock()}

            <Pressable onPress={handleContinueAndSaveMood} style={{ width: '100%' }}>
              <LinearGradient
                colors={['#FF8A2B', '#FF6200']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.ctaBtn}
              >
                <Text style={styles.ctaText}>{dict.streakCta}</Text>
              </LinearGradient>
            </Pressable>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlayBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  habitCard: {
    width: '100%',
    maxWidth: 316,
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingVertical: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 26,
    elevation: 12,
  },
  habitTopPill: {
    marginBottom: 6,
  },
  habitHeadline: {
    fontFamily: FONTS.extraBold,
    fontSize: 22,
    letterSpacing: -0.4,
    textAlign: 'center',
    marginTop: 4,
  },
  habitSub: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 3,
    marginBottom: 18,
  },
  habitActionRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  habitGhostBtn: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  habitGhostText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
  },
  habitPrimaryWrap: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  habitPrimaryBtn: {
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 11,
    alignItems: 'center',
  },
  habitPrimaryText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
  overlayCard: {
    width: '100%',
    maxWidth: 356,
    borderRadius: 28,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 28,
    elevation: 12,
  },
  overlayInner: {
    alignItems: 'center',
    width: '100%',
  },
  overlayBadge: {
    marginBottom: 6,
  },
  overlayBadgeText: {
    letterSpacing: 0.5,
  },
  overlayHeadline: {
    fontFamily: FONTS.extraBold,
    fontSize: 24,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  overlaySub: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 6,
  },
  streakStripWrap: {
    width: '100%',
    marginBottom: 18,
  },
  ctaBtn: {
    borderRadius: RADII.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  badgeUnlockCard: {
    width: '100%',
    maxWidth: 344,
    borderRadius: 30,
    paddingHorizontal: 24,
    paddingVertical: 26,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 14,
  },
  sunburstStage: {
    position: 'relative',
    width: 220,
    height: 156,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sunburstSvg: {
    position: 'absolute',
    top: -16,
  },
  badgeCaptionName: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    marginTop: 2,
    marginBottom: 12,
  },
  badgeUnlockHeadline: {
    fontFamily: FONTS.extraBold,
    fontSize: 24,
    letterSpacing: -0.5,
    textAlign: 'center',
    marginBottom: 6,
  },
  badgeUnlockSub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 22,
    paddingHorizontal: 6,
  },
  badgePrimaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  badgePrimaryText: {
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  badgeGhostBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  badgeGhostText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
  moodBox: {
    width: '100%',
    gap: 8,
    marginBottom: 14,
  },
  moodPrompt: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    textAlign: 'center',
  },
  moodPillsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  moodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  moodEmoji: {
    fontSize: 12,
  },
  moodChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
  },
  moodNoteInput: {
    borderRadius: RADII.input,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontFamily: FONTS.regular,
    fontSize: 12.5,
  },
});

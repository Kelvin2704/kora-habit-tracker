import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Check } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getPastel,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { addDays, getToday, toDateKey } from '../utils/dates';
import {
  FullDaySunburstGraphic,
  HabitCompleteGraphic,
  StreakFlameGraphic,
} from './CelebrationGraphics';

const CONFETTI_COLORS = ['#EA580C', '#10B981', '#F59E0B', '#38BDF8', '#FB923C', '#34D399'];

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
              top: height * 0.42,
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

export const CelebrationOverlay: React.FC = () => {
  const {
    state,
    theme,
    celebration,
    dismissCelebration,
    getDayStats,
    quickCompletionName,
    undoQuickCompletion,
  } = useKora();
  const lang = state.settings.language;
  const dict = getDict(lang);

  const cardAnim = useRef(new Animated.Value(0)).current;
  const dotAnims = useRef(Array.from({ length: 7 }, () => new Animated.Value(1))).current;
  const triggerRef = useRef(0);

  useEffect(() => {
    if (!celebration) return;
    triggerRef.current += 1;

    cardAnim.setValue(0);
    Animated.spring(cardAnim, {
      toValue: 1,
      useNativeDriver: true,
      damping: 16,
      stiffness: 210,
    }).start();

    if (celebration.kind === 'habit') {
      const timer = setTimeout(() => {
        Animated.timing(cardAnim, {
          toValue: 0,
          duration: 210,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start(() => dismissCelebration());
      }, 2500);
      return () => clearTimeout(timer);
    }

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
  }, [celebration, cardAnim, dotAnims, dismissCelebration]);

  if (!celebration) return null;

  const scale = cardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.86, 1],
  });

  if (celebration.kind === 'habit' && celebration.habit) {
    const habit = celebration.habit;
    const pastel = getPastel(habit.color, theme.isDark);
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
        <Pressable style={styles.overlayBackdrop} onPress={dismissCelebration}>
          <ConfettiBurst count={28} triggerKey={triggerRef.current} />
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
                  { backgroundColor: pastel.bg },
                ]}
              >
                <Text style={[BADGE_XS_TEXT, { color: pastel.fg }]}>
                  {dict.habitPlusOneBadge(celebration.habitStreak ?? 1)}
                </Text>
              </View>

              <HabitCompleteGraphic habit={habit} isDark={theme.isDark} size={116} />

              <Text style={[styles.habitHeadline, { color: theme.textPrimary }]}>
                {cheer}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.habitSub, { color: theme.textSecondary }]}
              >
                {dict.habitDoneLine(habit.name)}
              </Text>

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
                  onPress={dismissCelebration}
                  style={({ pressed }) => [
                    styles.habitPrimaryWrap,
                    canUndoHere ? { flex: 1 } : { minWidth: 150 },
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

  // Full-Day or Streak Milestone Center Celebration
  const today = getToday();
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  const streakCount = celebration.streakCount ?? 1;
  const isFullDay = !!celebration.isFullDay;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismissCelebration}>
      <Pressable style={styles.overlayBackdrop} onPress={dismissCelebration}>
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
                { backgroundColor: isFullDay ? theme.brandLight : theme.amberSoft },
              ]}
            >
              <Text
                style={[
                  BADGE_XS_TEXT,
                  styles.overlayBadgeText,
                  { color: isFullDay ? theme.brand : theme.amber },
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

            {/* 7-day Staggered Streak Strip */}
            <View style={[styles.stripBox, { backgroundColor: theme.surfaceSubtle }]}>
              {Array.from({ length: 7 }).map((_, idx) => {
                const offset = 6 - idx;
                const d = addDays(today, -offset);
                const st = getDayStats(toDateKey(d));
                const active = st.pct >= 60;
                const isTodayDot = offset === 0;
                const label = d
                  .toLocaleDateString(locale, { weekday: 'short' })
                  .slice(0, 2);

                return (
                  <Animated.View
                    key={idx}
                    style={[
                      styles.stripCol,
                      {
                        opacity: dotAnims[idx],
                        transform: [{ scale: dotAnims[idx] }],
                      },
                    ]}
                  >
                    <Text style={[styles.stripDay, { color: theme.textSecondary }]}>
                      {label.toUpperCase()}
                    </Text>
                    <View
                      style={[
                        styles.stripDot,
                        {
                          backgroundColor: active
                            ? isTodayDot
                              ? theme.brand
                              : theme.mint
                            : theme.card,
                        },
                      ]}
                    >
                      {active && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                    </View>
                  </Animated.View>
                );
              })}
            </View>

            <Pressable onPress={dismissCelebration} style={{ width: '100%' }}>
              <LinearGradient
                colors={theme.brandGradient}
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
    backgroundColor: 'rgba(18, 14, 12, 0.50)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  habitCard: {
    width: '100%',
    maxWidth: 312,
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
    marginBottom: 8,
  },
  habitHeadline: {
    fontFamily: FONTS.extraBold,
    fontSize: 21,
    letterSpacing: -0.4,
    textAlign: 'center',
    marginTop: 6,
  },
  habitSub: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 3,
    marginBottom: 16,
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
    paddingVertical: 10,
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
    paddingHorizontal: 18,
    paddingVertical: 10,
    alignItems: 'center',
  },
  habitPrimaryText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  overlayCard: {
    width: '100%',
    maxWidth: 348,
    borderRadius: 28,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.25,
    shadowRadius: 28,
    elevation: 12,
  },
  overlayInner: {
    alignItems: 'center',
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
    marginTop: 6,
    marginBottom: 4,
  },
  overlaySub: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 18,
    paddingHorizontal: 6,
  },
  stripBox: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderRadius: 16,
    marginBottom: 20,
  },
  stripCol: {
    alignItems: 'center',
    gap: 6,
  },
  stripDay: {
    fontFamily: FONTS.semiBold,
    fontSize: 10,
  },
  stripDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtn: {
    borderRadius: RADII.input,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
});

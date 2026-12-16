import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Check } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKora } from '../store/useKoraStore';
import { FONTS, getPastel, RADII } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { addDays, getToday, toDateKey } from '../utils/dates';
import { HabitIcon } from './HabitIcon';
import { MiniFlame, RoaringFlame } from './KoraLogo';

const CONFETTI_COLORS = ['#0F766E', '#10B981', '#34D399', '#F59E0B', '#FBBF24', '#FDE68A'];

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
        dist: 80 + Math.random() * 140,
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
          duration: 1200 + Math.random() * 450,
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
        const dy = Math.sin(p.angle) * p.dist + 90;
        const translateX = p.progress.interpolate({ inputRange: [0, 1], outputRange: [0, dx] });
        const translateY = p.progress.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, dy * 0.25 - 30, dy] });
        const opacity = p.progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] });
        const rotate = p.progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '320deg'] });

        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: width / 2,
              top: height * 0.36,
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
  const { state, theme, celebration, dismissCelebration, getDayStats } = useKora();
  const insets = useSafeAreaInsets();
  const lang = state.settings.language;
  const dict = getDict(lang);

  const bannerAnim = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;
  const triggerRef = useRef(0);

  useEffect(() => {
    if (!celebration) return;
    triggerRef.current += 1;

    if (celebration.kind === 'habit') {
      bannerAnim.setValue(0);
      Animated.spring(bannerAnim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 16,
        stiffness: 220,
      }).start();

      const timer = setTimeout(() => {
        Animated.timing(bannerAnim, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }).start(() => dismissCelebration());
      }, 2400);
      return () => clearTimeout(timer);
    }

    if (celebration.kind === 'streak') {
      cardAnim.setValue(0);
      Animated.spring(cardAnim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 16,
        stiffness: 180,
      }).start();
    }
  }, [celebration, bannerAnim, cardAnim, dismissCelebration]);

  if (!celebration) return null;

  if (celebration.kind === 'habit' && celebration.habit) {
    const habit = celebration.habit;
    const pastel = getPastel(habit.color, true);
    const cheer =
      dict.cheers[triggerRef.current % dict.cheers.length];

    const translateY = bannerAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [28, 0],
    });
    const scale = bannerAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.94, 1],
    });

    return (
      <View
        pointerEvents="box-none"
        style={[StyleSheet.absoluteFill, { zIndex: 90 }]}
      >
        <ConfettiBurst count={22} triggerKey={triggerRef.current} />
        <Animated.View
          style={[
            styles.bannerWrap,
            {
              bottom: Math.max(insets.bottom, 14) + 84,
              opacity: bannerAnim,
              transform: [{ translateY }, { scale }],
            },
          ]}
        >
          <Pressable
            onPress={dismissCelebration}
            style={[
              styles.bannerCard,
              {
                backgroundColor: 'rgba(24, 24, 27, 0.94)',
                borderColor: 'rgba(255, 255, 255, 0.12)',
              },
            ]}
          >
            <View style={styles.bannerLeft}>
              <View style={[styles.bannerIcon, { backgroundColor: pastel.bg }]}>
                <HabitIcon name={habit.icon} size={18} color={pastel.fg} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cheerText, { color: '#34D399' }]}>
                  {cheer}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.bannerName, { color: '#FAFAFA' }]}
                >
                  {habit.name}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.bannerStreakPill,
                { backgroundColor: 'rgba(245, 158, 11, 0.18)' },
              ]}
            >
              <MiniFlame size={13} color="#FBBF24" />
              <Text style={[styles.bannerStreakText, { color: '#FBBF24' }]}>
                {celebration.habitStreak ?? 1}d
              </Text>
            </View>
          </Pressable>
        </Animated.View>
      </View>
    );
  }

  // Full-Screen Streak Celebration Modal
  const today = getToday();
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  const streakCount = celebration.streakCount ?? 1;
  const isFullDay = !!celebration.isFullDay;

  const scale = cardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.86, 1],
  });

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
                styles.overlayBadge,
                { backgroundColor: theme.amberSoft },
              ]}
            >
              <Text style={[styles.overlayBadgeText, { color: theme.amber }]}>
                {isFullDay ? dict.streakBadgeFull : dict.streakBadgeExt}
              </Text>
            </View>

            <RoaringFlame size={90} />

            <Text style={[styles.overlayHeadline, { color: theme.textPrimary }]}>
              {dict.streakHeadline(streakCount)}
            </Text>
            <Text style={[styles.overlaySub, { color: theme.textSecondary }]}>
              {isFullDay
                ? dict.streakSubFull
                : dict.streakSubExt(celebration.habitName ?? '')}
            </Text>

            {/* 7-day Streak Strip */}
            <View
              style={[
                styles.stripBox,
                { backgroundColor: theme.surfaceSubtle },
              ]}
            >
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
                  <View key={idx} style={styles.stripCol}>
                    <Text style={[styles.stripDay, { color: theme.textSecondary }]}>
                      {label.toUpperCase()}
                    </Text>
                    <View
                      style={[
                        styles.stripDot,
                        {
                          backgroundColor: active
                            ? isTodayDot
                              ? theme.amber
                              : theme.mint
                            : theme.card,
                        },
                      ]}
                    >
                      {active && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                    </View>
                  </View>
                );
              })}
            </View>

            <Pressable onPress={dismissCelebration} style={{ width: '100%' }}>
              <LinearGradient
                colors={['#0F766E', '#10B981']}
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
  bannerWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  bannerCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 8,
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  bannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cheerText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  bannerName: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  bannerStreakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  bannerStreakText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  overlayBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  overlayCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    padding: 26,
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
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 10,
  },
  overlayBadgeText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  overlayHeadline: {
    fontFamily: FONTS.extraBold,
    fontSize: 27,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
    marginTop: 6,
    marginBottom: 6,
  },
  overlaySub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  stripBox: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 16,
    marginBottom: 22,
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
    paddingVertical: 15,
    alignItems: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
});

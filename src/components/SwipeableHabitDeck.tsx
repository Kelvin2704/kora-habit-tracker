import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Flame,
  Leaf,
  Lock,
  MoreHorizontal,
  Plus,
  Timer,
  Users,
} from 'lucide-react-native';
import { Habit, HabitLog, Language, TimeOfDay } from '../types/habit';
import {
  FONTS,
  getPastel,
  getPebbleShadowStyle,
  ThemePalette,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict, getTimeOfDayLabel } from '../i18n/translations';
import { getHabitLockedUntil, HabitSlot } from '../utils/schedule';
import { HabitIcon } from './HabitIcon';

export interface StackHabitItem {
  habit: Habit;
  log: HabitLog;
  slot?: HabitSlot;
  period: TimeOfDay;
  itemIsDone: boolean;
}

interface SwipeableHabitDeckProps {
  items: StackHabitItem[];
  isToday: boolean;
  isFuture: boolean;
  isPast: boolean;
  nowStr: string;
  theme: ThemePalette;
  language: Language;
  getHabitStreak: (habit: Habit) => number;
  getPodBadgeText: (habit: Habit) => string | undefined;
  onPressPodBadge?: (habit: Habit) => void;
  onToggleCheckin: (item: StackHabitItem) => void;
  onIncrement: (item: StackHabitItem) => void;
  onOpenDetail: (habitId: string) => void;
  onOpenQuickActions: (habit: Habit, slot?: HabitSlot) => void;
  onStartFocus?: (habit: Habit, slot?: HabitSlot) => void;
}

const SWIPE_THRESHOLD = 88;

export const SwipeableHabitDeck: React.FC<SwipeableHabitDeckProps> = ({
  items,
  isToday,
  isFuture,
  isPast,
  nowStr,
  theme,
  language,
  getHabitStreak,
  getPodBadgeText,
  onPressPodBadge,
  onToggleCheckin,
  onIncrement,
  onOpenDetail,
  onOpenQuickActions,
  onStartFocus,
}) => {
  const dict = getDict(language);
  const [cursor, setCursor] = useState(0);
  const pan = useRef(new Animated.ValueXY()).current;
  const animatingRef = useRef(false);

  // Clamp cursor if items array shrinks after completing an item
  useEffect(() => {
    if (items.length === 0) {
      setCursor(0);
    } else if (cursor >= items.length) {
      setCursor(0);
    }
  }, [items.length, cursor]);

  const currentIdx = items.length > 0 ? cursor % items.length : 0;
  const frontItem = items[currentIdx];
  const backItem1 = items.length > 1 ? items[(currentIdx + 1) % items.length] : undefined;
  const backItem2 = items.length > 2 ? items[(currentIdx + 2) % items.length] : undefined;

  const frontLockedUntil =
    frontItem && isToday
      ? getHabitLockedUntil(frontItem.habit, nowStr, frontItem.slot?.time)
      : null;

  const latestRef = useRef({
    frontItem,
    itemsLength: items.length,
    isFuture,
    isPast,
    frontLockedUntil,
    onToggleCheckin,
    onIncrement,
  });
  latestRef.current = {
    frontItem,
    itemsLength: items.length,
    isFuture,
    isPast,
    frontLockedUntil,
    onToggleCheckin,
    onIncrement,
  };

  const cycleNext = () => {
    const len = latestRef.current.itemsLength;
    if (len <= 1) return;
    setCursor((c) => (c + 1) % len);
  };

  const cyclePrev = () => {
    const len = latestRef.current.itemsLength;
    if (len <= 1) return;
    setCursor((c) => (c - 1 + len) % len);
  };

  const cycleNextWithSlide = () => {
    const len = latestRef.current.itemsLength;
    if (len <= 1 || animatingRef.current) return;
    animatingRef.current = true;
    Animated.timing(pan, {
      toValue: { x: -42, y: 0 },
      duration: 110,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      cycleNext();
      pan.setValue({ x: 42, y: 0 });
      Animated.timing(pan, {
        toValue: { x: 0, y: 0 },
        duration: 180,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }).start(() => {
        animatingRef.current = false;
      });
    });
  };

  const cyclePrevWithSlide = () => {
    const len = latestRef.current.itemsLength;
    if (len <= 1 || animatingRef.current) return;
    animatingRef.current = true;
    Animated.timing(pan, {
      toValue: { x: 42, y: 0 },
      duration: 110,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      cyclePrev();
      pan.setValue({ x: -42, y: 0 });
      Animated.timing(pan, {
        toValue: { x: 0, y: 0 },
        duration: 180,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }).start(() => {
        animatingRef.current = false;
      });
    });
  };

  const triggerSwipeAction = (direction: 'left' | 'right') => {
    const ctx = latestRef.current;
    if (!ctx.frontItem || animatingRef.current) return;

    const item = ctx.frontItem;
    const isReadOnly = ctx.isFuture || ctx.isPast || !!ctx.frontLockedUntil;

    if (direction === 'right') {
      if (isReadOnly) {
        Animated.spring(pan, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
          friction: 6,
          tension: 90,
        }).start();
        return;
      }

      // Completed habits stay completed on right-swipe: simply cycle to the next card (or spring back if only 1)
      if (item.itemIsDone) {
        if (ctx.itemsLength <= 1) {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
            friction: 6,
            tension: 90,
          }).start();
          return;
        }
        animatingRef.current = true;
        Animated.timing(pan, {
          toValue: { x: 420, y: 24 },
          duration: 210,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start(() => {
          pan.setValue({ x: 0, y: 0 });
          animatingRef.current = false;
          cycleNext();
        });
        return;
      }

      const target = item.slot?.target ?? item.habit.target;
      const isCounter = item.habit.type === 'counter' && (!item.slot || target > 1);
      const willFinishCounter = isCounter && item.log.value + 1 >= target;

      if (isCounter && !willFinishCounter) {
        // Bounce back softly while incrementing +1 toward goal
        animatingRef.current = true;
        ctx.onIncrement(item);
        Animated.spring(pan, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
          friction: 6,
          tension: 90,
        }).start(() => {
          animatingRef.current = false;
        });
        return;
      }

      animatingRef.current = true;
      Animated.timing(pan, {
        toValue: { x: 420, y: 24 },
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start(() => {
        pan.setValue({ x: 0, y: 0 });
        animatingRef.current = false;
        if (isCounter) ctx.onIncrement(item);
        else ctx.onToggleCheckin(item);
      });
      return;
    }

    // Swipe Left -> glide card out left and advance to next card in stack
    if (ctx.itemsLength <= 1) {
      Animated.spring(pan, {
        toValue: { x: 0, y: 0 },
        useNativeDriver: false,
        friction: 6,
        tension: 90,
      }).start();
      return;
    }

    animatingRef.current = true;
    Animated.timing(pan, {
      toValue: { x: -420, y: 20 },
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      pan.setValue({ x: 0, y: 0 });
      animatingRef.current = false;
      cycleNext();
    });
  };

  const triggerButtonAction = (item: StackHabitItem) => {
    if (animatingRef.current) return;
    if (isReadOnly) {
      onOpenDetail(item.habit.id);
      return;
    }
    const target = item.slot?.target ?? item.habit.target;
    const isCounter = item.habit.type === 'counter' && (!item.slot || target > 1);
    const willFinishCounter = isCounter && item.log.value + 1 >= target;

    if (isCounter && !willFinishCounter) {
      onIncrement(item);
      return;
    }

    animatingRef.current = true;
    const exitX = item.itemIsDone ? -400 : 400;
    Animated.timing(pan, {
      toValue: { x: exitX, y: 18 },
      duration: 270,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      pan.setValue({ x: 0, y: 0 });
      animatingRef.current = false;
      if (isCounter) onIncrement(item);
      else onToggleCheckin(item);
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          !animatingRef.current &&
          Math.abs(g.dx) > 10 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.15,
        onPanResponderMove: (_, g) => {
          pan.setValue({ x: g.dx, y: g.dy * 0.16 });
        },
        onPanResponderRelease: (_, g) => {
          if (g.dx > SWIPE_THRESHOLD || g.vx > 0.65) {
            triggerSwipeAction('right');
          } else if (g.dx < -SWIPE_THRESHOLD || g.vx < -0.65) {
            triggerSwipeAction('left');
          } else {
            Animated.spring(pan, {
              toValue: { x: 0, y: 0 },
              useNativeDriver: false,
              friction: 6,
              tension: 90,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
            friction: 6,
            tension: 90,
          }).start();
        },
      }),
    [pan]
  );

  if (!frontItem) return null;

  const rotate = pan.x.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ['-7deg', '0deg', '7deg'],
    extrapolate: 'clamp',
  });

  const cardOpacity = pan.x.interpolate({
    inputRange: [-380, -150, 0, 150, 380],
    outputRange: [0.22, 0.92, 1, 0.92, 0.22],
    extrapolate: 'clamp',
  });

  const rightStampOpacity = pan.x.interpolate({
    inputRange: [24, 96],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const leftStampOpacity = pan.x.interpolate({
    inputRange: [-96, -24],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const backScale1 = pan.x.interpolate({
    inputRange: [-160, 0, 160],
    outputRange: [1, 0.945, 1],
    extrapolate: 'clamp',
  });

  const backTranslateY1 = pan.x.interpolate({
    inputRange: [-160, 0, 160],
    outputRange: [0, -12, 0],
    extrapolate: 'clamp',
  });

  const pastel = getPastel(frontItem.habit.color, theme.isDark);
  const backPastel1 = backItem1
    ? getPastel(backItem1.habit.color, theme.isDark)
    : undefined;
  const backPastel2 = backItem2
    ? getPastel(backItem2.habit.color, theme.isDark)
    : undefined;

  const target = frontItem.slot?.target ?? frontItem.habit.target;
  const isCounter =
    frontItem.habit.type === 'counter' && (!frontItem.slot || target > 1);
  const counterPct = isCounter
    ? Math.min(100, Math.round((frontItem.log.value / target) * 100))
    : 0;
  const isReadOnly = isFuture || isPast;
  const streak = frontItem.slot ? 0 : getHabitStreak(frontItem.habit);
  const podBadge = getPodBadgeText(frontItem.habit);
  const timeText = frontItem.slot?.time
    ? frontItem.slot.time
    : frontItem.habit.timeOfDay === 'Anytime'
    ? dict.Anytime
    : frontItem.habit.time || '08:00';
  const periodText = getTimeOfDayLabel(language, frontItem.period);
  const detailText =
    frontItem.habit.type === 'counter'
      ? `${target} ${frontItem.habit.unit}`
      : `${frontItem.habit.duration || 15} ${dict.minUnit}`;

  return (
    <View style={styles.container}>
      {/* Layered Card Stack Stage (extra top spacing so peeking back cards sit cleanly) */}
      <View
        style={[
          styles.deckStage,
          { paddingTop: backItem2 ? 26 : backItem1 ? 14 : 4 },
        ]}
      >
        {/* Back Card +2 */}
        {backItem2 && (
          <View
            pointerEvents="none"
            style={[
              styles.backCard,
              styles.backCard2,
              {
                backgroundColor: theme.isDark ? '#221E20' : '#F2ECE4',
                borderColor: backPastel2 ? backPastel2.border : 'transparent',
                borderWidth: backPastel2 ? 0.75 : 0,
              },
            ]}
          >
            {backPastel2 && (
              <LinearGradient
                colors={backPastel2.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
              />
            )}
          </View>
        )}

        {/* Back Card +1 */}
        {backItem1 && backPastel1 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.backCard,
              styles.backCard1,
              {
                backgroundColor: theme.isDark ? '#262123' : '#FFFFFF',
                borderColor: backPastel1.border,
                borderWidth: 0.75,
                transform: [
                  { scale: backScale1 },
                  { translateY: backTranslateY1 },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={backPastel1.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
            />
            <Text
              numberOfLines={1}
              style={[styles.backPeekTitle, { color: backPastel1.fg }]}
            >
              {backItem1.habit.name}
            </Text>
          </Animated.View>
        )}

        {/* Draggable Front Hero Card (gradient depth + subtle thin border + unclipped soft shadow) */}
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.frontCard,
            Platform.OS === 'web' &&
              ({
                cursor: 'grab',
                touchAction: 'pan-y',
                userSelect: 'none',
              } as object),
            {
              backgroundColor: theme.isDark ? '#242023' : '#FFFFFF',
              borderColor: pastel.border,
              borderWidth: 1,
              opacity: cardOpacity,
              transform: [
                { translateX: pan.x },
                { translateY: pan.y },
                { rotate },
              ],
            },
            Platform.OS === 'web'
              ? ({
                  boxShadow: theme.isDark
                    ? '0 10px 26px rgba(0, 0, 0, 0.42)'
                    : '0 10px 24px rgba(28, 25, 23, 0.085), 0 2px 6px rgba(28, 25, 23, 0.04)',
                } as object)
              : getPebbleShadowStyle(theme),
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={pastel.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 28 }]}
          />
          {/* Swipe Right Feedback Stamp */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.dragStamp,
              styles.dragStampLeft,
              {
                backgroundColor: frontLockedUntil ? theme.ink : '#22C55E',
                opacity: rightStampOpacity,
              },
            ]}
          >
            <Text
              style={[
                styles.dragStampText,
                frontLockedUntil && {
                  color: theme.isDark ? '#1C1917' : '#FFFFFF',
                },
              ]}
            >
              {frontLockedUntil
                ? `🔒 ${dict.stackSwipeLockMsg(frontLockedUntil)}`
                : frontItem.itemIsDone
                ? `✓ ${dict.stackCompletedBtn}`
                : isCounter
                ? `+1 ${frontItem.habit.unit}`
                : dict.stackSwipeDone}
            </Text>
          </Animated.View>

          {/* Swipe Left Feedback Stamp */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.dragStamp,
              styles.dragStampRight,
              {
                backgroundColor: theme.ink,
                opacity: leftStampOpacity,
              },
            ]}
          >
            <Text
              style={[
                styles.dragStampText,
                { color: theme.isDark ? '#1C1917' : '#FFFFFF' },
              ]}
            >
              {dict.stackSwipeLater}
            </Text>
          </Animated.View>

          {/* Card Header Row */}
          <View style={styles.cardTopRow}>
            <View style={styles.cardBadgesRow}>
              <View
                style={[
                  styles.timePill,
                  { backgroundColor: theme.card },
                ]}
              >
                <Clock size={12} color={theme.brand} strokeWidth={2.3} />
                <Text style={[styles.timePillText, { color: theme.textPrimary }]}>
                  {timeText} · {periodText}
                </Text>
              </View>
              {frontItem.log.liteCompleted && frontItem.itemIsDone && (
                <View
                  style={[
                    styles.podPill,
                    {
                      backgroundColor: theme.isDark
                        ? 'rgba(16, 185, 129, 0.22)'
                        : 'rgba(16, 185, 129, 0.14)',
                    },
                  ]}
                >
                  <Leaf size={11} color="#10B981" strokeWidth={2.4} />
                  <Text style={[styles.podPillText, { color: '#10B981' }]}>
                    {dict.liteModeBadge}
                  </Text>
                </View>
              )}
              {Boolean(podBadge) && (
                <Pressable
                  onPress={() => onPressPodBadge?.(frontItem.habit)}
                  style={[
                    styles.podPill,
                    { backgroundColor: theme.brandLight },
                  ]}
                >
                  <Users size={11} color={theme.brand} strokeWidth={2.4} />
                  <Text style={[styles.podPillText, { color: theme.brand }]}>
                    {podBadge}
                  </Text>
                </Pressable>
              )}
            </View>

            <View style={styles.topIconActions}>
              <Pressable
                onPress={() => onOpenDetail(frontItem.habit.id)}
                accessibilityLabel={frontItem.habit.name}
                style={({ pressed }) => [
                  styles.circleActionBtn,
                  WEB_EASE_TRANSITION,
                  {
                    backgroundColor: theme.card,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <ArrowUpRight size={16} color={theme.textPrimary} strokeWidth={2.2} />
              </Pressable>
              <Pressable
                onPress={() =>
                  onOpenQuickActions(frontItem.habit, frontItem.slot)
                }
                style={({ pressed }) => [
                  styles.circleActionBtn,
                  WEB_EASE_TRANSITION,
                  {
                    backgroundColor: theme.card,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <MoreHorizontal size={16} color={theme.textSecondary} strokeWidth={2.2} />
              </Pressable>
            </View>
          </View>

          {/* Center Hero Icon + Habit Title + Meta */}
          <View style={styles.cardHeroCenter}>
            <View
              style={[
                styles.heroIconWrap,
                {
                  backgroundColor: theme.isDark
                    ? 'rgba(255, 255, 255, 0.12)'
                    : 'rgba(255, 255, 255, 0.90)',
                  borderColor: pastel.border,
                  borderWidth: 1,
                },
              ]}
            >
              <HabitIcon name={frontItem.habit.icon} size={26} color={pastel.fg} />
            </View>

            <Text
              numberOfLines={2}
              style={[styles.heroTitle, { color: theme.textPrimary }]}
            >
              {frontItem.habit.name}
            </Text>

            <View style={styles.heroMetaRow}>
              <Text style={[styles.heroMetaText, { color: theme.textSecondary }]}>
                {detailText}
              </Text>
              {!isReadOnly && !frontItem.slot && (
                <View style={styles.streakInline}>
                  <Flame size={13} color={theme.amber} strokeWidth={2.3} />
                  <Text style={[styles.streakInlineText, { color: theme.amber }]}>
                    {dict.streakShort(streak)}
                  </Text>
                </View>
              )}
            </View>

            {isCounter && !isFuture && (
              <View style={styles.counterBlock}>
                <View style={styles.counterHeader}>
                  <Text style={[styles.counterVal, { color: theme.textSecondary }]}>
                    {frontItem.log.value}/{target} {frontItem.habit.unit}
                  </Text>
                  <Text style={[styles.counterPct, { color: '#22C55E' }]}>
                    {counterPct}%
                  </Text>
                </View>
                <View
                  style={[styles.barTrack, { backgroundColor: theme.card }]}
                >
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${counterPct}%`,
                        backgroundColor: frontItem.itemIsDone
                          ? '#22C55E'
                          : '#10B981',
                      },
                    ]}
                  />
                </View>
              </View>
            )}
          </View>

          {/* Bottom Floating Controls (← | Primary CTA | →) matching Reference */}
          <View style={styles.deckControlsRow}>
            <Pressable
              disabled={items.length <= 1}
              onPress={cyclePrevWithSlide}
              style={({ pressed }) => [
                styles.navOrbBtn,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  backgroundColor: theme.card,
                  opacity: items.length <= 1 ? 0.35 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <ArrowLeft size={18} color={theme.ink} strokeWidth={2.3} />
            </Pressable>

            <Pressable
              disabled={!!frontLockedUntil}
              onPress={() => triggerButtonAction(frontItem)}
              style={({ pressed }) => [
                styles.centerActionWrap,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  transform: [{ scale: pressed && !frontLockedUntil ? 0.96 : 1 }],
                },
              ]}
            >
              {frontLockedUntil ? (
                <View
                  style={[
                    styles.centerActionPill,
                    { backgroundColor: theme.card },
                  ]}
                >
                  <Lock size={14} color={theme.textSecondary} strokeWidth={2.3} />
                  <Text
                    style={[
                      styles.centerActionText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {dict.habitOpensAt(frontLockedUntil)}
                  </Text>
                </View>
              ) : frontItem.itemIsDone ? (
                <View
                  style={[
                    styles.centerActionPill,
                    { backgroundColor: '#22C55E' },
                  ]}
                >
                  <Check size={16} color="#FFFFFF" strokeWidth={2.8} />
                  <Text style={styles.centerActionTextLight}>
                    {dict.stackCompletedBtn}
                  </Text>
                </View>
              ) : (
                <LinearGradient
                  colors={theme.brandGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.centerActionPill}
                >
                  {isCounter ? (
                    <Plus size={16} color="#FFFFFF" strokeWidth={2.8} />
                  ) : (
                    <Check size={16} color="#FFFFFF" strokeWidth={2.8} />
                  )}
                  <Text style={styles.centerActionTextLight}>
                    {isReadOnly
                      ? dict.podsViewDetailBtn
                      : isCounter
                      ? `+1 ${frontItem.habit.unit}`
                      : dict.stackCompleteBtn}
                  </Text>
                </LinearGradient>
              )}
            </Pressable>

            {onStartFocus &&
              isToday &&
              !frontLockedUntil &&
              !frontItem.itemIsDone &&
              !frontItem.log.skipped &&
              (frontItem.habit.duration || 0) > 0 && (
                <Pressable
                  onPress={() => onStartFocus(frontItem.habit, frontItem.slot)}
                  accessibilityLabel={dict.focusTimerBtn}
                  style={({ pressed }) => [
                    styles.navOrbBtn,
                    WEB_EASE_TRANSITION,
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.brand,
                      borderWidth: 1.5,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Timer size={18} color={theme.brand} strokeWidth={2.2} />
                </Pressable>
              )}

            <Pressable
              disabled={items.length <= 1}
              onPress={cycleNextWithSlide}
              style={({ pressed }) => [
                styles.navOrbBtn,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  backgroundColor: theme.card,
                  opacity: items.length <= 1 ? 0.35 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <ArrowRight size={18} color={theme.ink} strokeWidth={2.3} />
            </Pressable>
          </View>
        </Animated.View>
      </View>

      {/* Deck Position + Contextual Hint Footer */}
      <View style={styles.footerRow}>
        <Text style={[styles.counterFooterText, { color: theme.textSecondary }]}>
          {currentIdx + 1}/{items.length} ·{' '}
          {frontLockedUntil ? dict.stackLockedHint : dict.stackHint}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 6,
    paddingBottom: 14,
    paddingHorizontal: 2,
    gap: 14,
  },
  deckStage: {
    position: 'relative',
    alignItems: 'center',
  },
  backCard: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 22,
    height: 60,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 6,
    overflow: 'hidden',
  },
  backCard2: {
    left: 24,
    right: 24,
    top: 4,
    zIndex: 0,
  },
  backCard1: {
    zIndex: 1,
  },
  backPeekTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    opacity: 0.75,
  },
  frontCard: {
    width: '100%',
    borderRadius: 28,
    padding: 16,
    gap: 16,
    zIndex: 2,
    position: 'relative',
  },
  dragStamp: {
    position: 'absolute',
    top: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    zIndex: 10,
  },
  dragStampLeft: {
    left: 16,
  },
  dragStampRight: {
    right: 16,
  },
  dragStampText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  timePillText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  podPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
  },
  podPillText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  topIconActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  circleActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeroCenter: {
    alignItems: 'center',
    paddingVertical: 8,
    gap: 8,
  },
  heroIconWrap: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  heroTitle: {
    fontFamily: FONTS.bold,
    fontSize: 20,
    textAlign: 'center',
    lineHeight: 26,
    paddingHorizontal: 6,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroMetaText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  streakInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  streakInlineText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  counterBlock: {
    width: '86%',
    gap: 6,
    marginTop: 4,
  },
  counterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  counterVal: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  counterPct: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  deckControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 4,
  },
  navOrbBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerActionWrap: {
    flex: 1,
  },
  centerActionPill: {
    height: 44,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 16,
  },
  centerActionText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
  centerActionTextLight: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  footerRow: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  counterFooterText: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});

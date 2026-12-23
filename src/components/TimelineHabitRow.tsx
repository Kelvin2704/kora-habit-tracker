import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Check, Leaf, Lock, Moon, MoreVertical, Plus, Users } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Habit, HabitLog, Language } from '../types/habit';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getPastel,
  getPebbleShadowStyle,
  RADII,
  ThemePalette,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict } from '../i18n/translations';
import type { HabitSlot } from '../utils/schedule';
import { HabitIcon } from './HabitIcon';

interface TimelineHabitRowProps {
  habit: Habit;
  log: HabitLog;
  slot?: HabitSlot;
  lockedUntil?: string | null;
  slotHasUnassignedProgress?: boolean;
  isDone: boolean;
  isSkipped: boolean;
  isNextUp: boolean;
  isFuture: boolean;
  isPast: boolean;
  exiting?: boolean;
  streak: number;
  podBadgeText?: string;
  onPressPodBadge?: () => void;
  theme: ThemePalette;
  language: Language;
  onPressCard: () => void;
  onToggleCheckin: () => void;
  onIncrement: () => void;
  onToggleSkip: () => void;
  onOpenOptions: () => void;
}

export const TimelineHabitRow: React.FC<TimelineHabitRowProps> = React.memo(({
  habit,
  log,
  slot,
  lockedUntil,
  slotHasUnassignedProgress,
  isDone,
  isSkipped,
  isNextUp,
  isFuture,
  isPast,
  exiting = false,
  streak,
  podBadgeText,
  onPressPodBadge,
  theme,
  language,
  onPressCard,
  onToggleCheckin,
  onIncrement,
  onToggleSkip,
  onOpenOptions,
}) => {
  const dict = getDict(language);
  const pastel = getPastel(habit.color, theme.isDark);
  const isReadOnly = isFuture || isPast;
  const compact = useWindowDimensions().width < 380;
  const nodeFill = theme.isDark ? '#0F766E' : theme.brand;
  const target = slot?.target ?? habit.target;
  const isCounter = habit.type === 'counter' && (!slot || target > 1);
  const waitUntil = isSkipped ? null : lockedUntil;
  const isTimeLocked = !!waitUntil;
  const actionName = slot ? `${habit.name}, ${slot.time}` : habit.name;

  const pct =
    isCounter
      ? Math.min(100, Math.round((log.value / target) * 100))
      : isDone
      ? 100
      : 0;

  const lineAnim = useRef(new Animated.Value(isDone ? 100 : 0)).current;
  const nodeScale = useRef(new Animated.Value(1)).current;
  const barAnim = useRef(new Animated.Value(pct)).current;
  const exitAnim = useRef(new Animated.Value(1)).current;
  const prevDoneRef = useRef(isDone);

  useEffect(() => {
    if (!exiting) {
      exitAnim.setValue(1);
      return;
    }
    Animated.timing(exitAnim, {
      toValue: 0,
      duration: 280,
      delay: 70,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [exiting, exitAnim]);

  useEffect(() => {
    Animated.timing(lineAnim, {
      toValue: isDone ? 100 : 0,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    if (isDone && !prevDoneRef.current) {
      nodeScale.setValue(0.68);
      Animated.spring(nodeScale, {
        toValue: 1,
        useNativeDriver: true,
        damping: 11,
        stiffness: 230,
      }).start();
    }
    prevDoneRef.current = isDone;
  }, [isDone, lineAnim, nodeScale]);

  useEffect(() => {
    Animated.timing(barAnim, {
      toValue: pct,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [pct, barAnim]);

  const railTimeLabel = slot
    ? slot.time
    : habit.timeOfDay === 'Anytime'
    ? dict.Anytime
    : habit.time || '08:00';

  const isAnytimeUnslotted = !slot && habit.timeOfDay === 'Anytime';

  const cardMeta = slot
    ? habit.type === 'counter'
      ? `${target} ${habit.unit}`
      : `${habit.duration || 15} ${dict.minUnit}`
    : habit.type === 'counter'
    ? `${habit.target} ${habit.unit}`
    : `${habit.duration || 15} ${dict.minUnit}`;

  const renderRailDot = () => {
    const dotBg = isDone
      ? '#22C55E'
      : isSkipped
      ? theme.amber
      : theme.card;
    const dotBorder = isDone
      ? '#22C55E'
      : isSkipped
      ? theme.amber
      : isNextUp
      ? theme.brand
      : theme.isDark
      ? '#3F3A3E'
      : '#D8CFC4';

    return (
      <View
        style={[
          styles.railDotWrap,
          compact && styles.compactRailDotWrap,
        ]}
        pointerEvents="none"
      >
        <Animated.View
          style={[
            styles.railDot,
            {
              backgroundColor: dotBg,
              borderColor: dotBorder,
              transform: [{ scale: nodeScale }],
            },
          ]}
        />
      </View>
    );
  };

  const renderInternalIcon = () => {
    const boxBg = isDone
      ? pastel.bgStrong
      : isSkipped || isFuture || isPast
      ? theme.surfaceHover
      : pastel.bg;
    const iconColor = isSkipped || isFuture || isPast ? theme.textSecondary : pastel.fg;

    return (
      <View
        style={[
          styles.internalIconBox,
          compact && styles.compactInternalIconBox,
          WEB_EASE_TRANSITION,
          { backgroundColor: boxBg },
        ]}
      >
        <HabitIcon name={habit.icon} size={compact ? 17 : 18} color={iconColor} />
        {isSkipped && (
          <View
            style={[
              styles.nodeStatusBadge,
              { backgroundColor: theme.amber, borderColor: theme.card },
            ]}
          >
            <Moon size={8} color="#FFFFFF" strokeWidth={2.5} />
          </View>
        )}
        {!isSkipped && isTimeLocked && (
          <View
            style={[
              styles.nodeStatusBadge,
              { backgroundColor: theme.textSecondary, borderColor: theme.card },
            ]}
          >
            <Lock size={8} color="#FFFFFF" strokeWidth={2.5} />
          </View>
        )}
      </View>
    );
  };

  const renderRightAction = () => {
    if (isFuture) {
      if (isCounter && !slot) {
        return (
          <Text style={[styles.counterDoneText, { color: theme.textSecondary }]}>
            {target} {habit.unit}
          </Text>
        );
      }
      return null;
    }

    if (isPast) {
      if (isSkipped) {
        return (
          <View style={[BADGE_XS, { backgroundColor: theme.surfaceSubtle }]}>
            <Text style={[BADGE_XS_TEXT, { color: theme.textSecondary }]}>
              {dict.restDay}
            </Text>
          </View>
        );
      }
      if (isCounter) {
        return (
          <Text
            style={[
              styles.counterDoneText,
              { color: isDone ? pastel.fg : theme.textSecondary },
            ]}
          >
            {log.value}/{target}
          </Text>
        );
      }
      if (isDone) {
        return (
          <View style={styles.actionTarget}>
            <View style={[styles.checkCircleDone, { backgroundColor: nodeFill }]}>
              <Check size={13} color="#FFFFFF" strokeWidth={3} />
            </View>
          </View>
        );
      }
      if (!(slot && slotHasUnassignedProgress)) {
        return (
          <Text style={[styles.missedText, { color: theme.textSecondary }]}>
            {dict.dayMissed}
          </Text>
        );
      }
      return null;
    }

    // Today — minimalist right-side controls
    if (isSkipped) {
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={dict.resumeHabitLabel(habit.name)}
          onPress={(e) => {
            e.stopPropagation();
            onToggleSkip();
          }}
          style={({ pressed }) => [
            BADGE_XS,
            WEB_EASE_TRANSITION,
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
            { backgroundColor: theme.amberSoft, opacity: pressed ? 0.78 : 1 },
          ]}
        >
          <Text style={[BADGE_XS_TEXT, { color: theme.amber }]}>
            {dict.restDay}
          </Text>
        </Pressable>
      );
    }

    if (waitUntil && !isDone) {
      return (
        <View
          accessibilityLabel={`${dict.habitNotDue}. ${dict.habitOpensAt(waitUntil)}`}
          style={[BADGE_XS, { backgroundColor: theme.surfaceSubtle }]}
        >
          <Text style={[BADGE_XS_TEXT, { color: theme.textSecondary }]}>
            {dict.habitNotDue}
          </Text>
        </View>
      );
    }

    if (isCounter) {
      if (isDone) {
        return (
          <View style={[BADGE_XS, styles.counterBadge, { backgroundColor: pastel.bg }]}>
            <Check size={11.5} color={pastel.fg} strokeWidth={2.6} />
            <Text style={[BADGE_XS_TEXT, { color: pastel.fg }]}>
              {log.value}/{target}
            </Text>
          </View>
        );
      }
      return (
        <View style={styles.counterMinimalRow}>
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.counterText, { color: theme.textSecondary }]}
          >
            {log.value}/{target}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={dict.incrementHabitLabel(actionName)}
            onPress={(event) => {
              event.stopPropagation();
              onIncrement();
            }}
            style={({ pressed }) => [
              styles.actionTarget,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              { opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <View
              style={[
                styles.incrementCircle,
                {
                  backgroundColor: theme.surfaceSubtle,
                },
              ]}
            >
              <Plus size={14} color={theme.brand} strokeWidth={2.4} />
            </View>
          </Pressable>
        </View>
      );
    }

    // Minimalist check-in circle on right
    return (
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={actionName}
        accessibilityHint={isDone ? dict.uncheckHabitLabel(actionName) : dict.completeHabitLabel(actionName)}
        accessibilityState={{ checked: isDone }}
        onPress={(e) => {
          e.stopPropagation();
          onToggleCheckin();
        }}
        style={({ pressed }) => [
          styles.actionTarget,
          WEB_EASE_TRANSITION,
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
          { opacity: pressed ? 0.72 : 1 },
        ]}
      >
        {isDone ? (
          <Animated.View
            style={[
              styles.checkCircleDone,
              { backgroundColor: nodeFill, transform: [{ scale: nodeScale }] },
            ]}
          >
            <Check size={13} color="#FFFFFF" strokeWidth={3} />
          </Animated.View>
        ) : (
          <View
            style={[
              styles.checkCirclePending,
              {
                borderColor: theme.isDark ? '#4B5563' : '#D4CCC0',
              },
            ]}
          />
        )}
      </Pressable>
    );
  };

  const webCardTransition =
    Platform.OS === 'web' ? WEB_EASE_TRANSITION : undefined;

  const exitTranslateX = exitAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [isDone ? 26 : -26, 0],
  });
  const exitScale = exitAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1],
  });

  return (
    <Animated.View
      pointerEvents={exiting ? 'none' : 'auto'}
      style={[
        styles.rowContainer,
        compact && styles.compactRowContainer,
        {
          opacity: exitAnim,
          transform: [{ translateX: exitTranslateX }, { scale: exitScale }],
        },
      ]}
    >
      {/* Left-aligned Time Label */}
      <Text
        numberOfLines={1}
        style={[
          styles.timeCol,
          compact && styles.compactTimeCol,
          isAnytimeUnslotted && styles.timeColAnytime,
          {
            color: isDone ? theme.textSecondary : theme.textPrimary,
            opacity: isDone || isAnytimeUnslotted ? 0.72 : 1,
          },
        ]}
      >
        {railTimeLabel}
      </Text>

      {/* Dashed vertical track */}
      <View
        style={[
          styles.dashedTrack,
          compact && styles.compactTrackLeft,
          { borderColor: theme.lineMuted },
        ]}
      />

      {/* Animated vertical progress line flowing top -> bottom */}
      <View
        style={[styles.mintTrackContainer, compact && styles.compactTrackLeft]}
        pointerEvents="none"
      >
        <Animated.View
          style={[
            styles.mintTrackFill,
            {
              backgroundColor: '#22C55E',
              height: lineAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>

      {/* Minimal Status Dot on the Time Rail */}
      {renderRailDot()}

      <Pressable
        onPress={onPressCard}
        style={({ pressed }) => [
          styles.card,
          compact && styles.compactCard,
          webCardTransition,
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
          {
            backgroundColor: theme.isDark ? '#221E22' : '#FFFFFF',
            borderColor: isSkipped ? theme.lineMuted : pastel.border,
            borderWidth: 1,
            opacity: isSkipped ? 0.65 : isPast && !isDone ? 0.85 : pressed ? 0.94 : 1,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
          Platform.OS === 'web'
            ? ({
                boxShadow: theme.isDark
                  ? '0 4px 14px rgba(0, 0, 0, 0.32)'
                  : isNextUp
                  ? '0 8px 20px rgba(28, 25, 23, 0.08), 0 2px 6px rgba(28, 25, 23, 0.04)'
                  : '0 4px 14px rgba(28, 25, 23, 0.05)',
              } as object)
            : isNextUp
            ? getPebbleShadowStyle(theme)
            : styles.cardShadow,
        ]}
      >
        {!isSkipped && (
          <LinearGradient
            pointerEvents="none"
            colors={isDone ? pastel.gradient : pastel.softGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 21 }]}
          />
        )}
        <View style={styles.cardMain}>
          {renderInternalIcon()}
          <View style={styles.titleBlock}>
            <Text
              numberOfLines={2}
              style={[
                styles.habitTitle,
                { color: theme.textPrimary, opacity: isDone ? 0.68 : 1 },
              ]}
            >
              {habit.name}
            </Text>
            <View style={styles.metaRow}>
              <Text numberOfLines={1} style={[styles.metaText, { color: theme.textSecondary }]}>
                {cardMeta}
              </Text>
              {!isReadOnly && !slot && (
                <Text style={[styles.streakMeta, { color: theme.amber }]}>
                  · {dict.streakShort(streak)}
                </Text>
              )}
              {log.liteCompleted && isDone && (
                <View
                  style={[
                    styles.podInlinePill,
                    {
                      backgroundColor: theme.isDark
                        ? 'rgba(16, 185, 129, 0.2)'
                        : 'rgba(16, 185, 129, 0.12)',
                    },
                  ]}
                >
                  <Leaf size={9.5} color="#10B981" strokeWidth={2.4} />
                  <Text
                    numberOfLines={1}
                    style={[styles.podInlineText, { color: '#10B981' }]}
                  >
                    {dict.liteModeBadge}
                  </Text>
                </View>
              )}
              {Boolean(podBadgeText) && (
                <Pressable
                  disabled={!onPressPodBadge}
                  onPress={(e) => {
                    e.stopPropagation();
                    onPressPodBadge?.();
                  }}
                  style={({ pressed }) => [
                    styles.podInlinePill,
                    WEB_EASE_TRANSITION,
                    { backgroundColor: theme.brandLight },
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    { opacity: pressed && onPressPodBadge ? 0.72 : 1 },
                  ]}
                >
                  <Users size={9.5} color={theme.brand} strokeWidth={2.4} />
                  <Text
                    numberOfLines={1}
                    style={[styles.podInlineText, { color: theme.brand }]}
                  >
                    {podBadgeText}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.rightGroup}>
            {renderRightAction()}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={dict.habitOptionsLabel(actionName)}
              onPress={(event) => {
                event.stopPropagation();
                onOpenOptions();
              }}
              style={({ pressed }) => [
                styles.menuTrigger,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                { opacity: pressed ? 0.45 : 0.7 },
              ]}
            >
              <MoreVertical size={15} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Smooth animated counter progress bar */}
        {isCounter && !isFuture && !isSkipped && (
          <View style={[styles.barTrack, { backgroundColor: theme.surfaceSubtle }]}>
            <Animated.View
              style={[
                styles.barFill,
                {
                  backgroundColor: isDone ? '#22C55E' : '#10B981',
                  opacity: 1,
                  width: barAnim.interpolate({
                    inputRange: [0, 100],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  rowContainer: {
    position: 'relative',
    paddingLeft: 52,
    paddingBottom: 10,
  },
  compactRowContainer: {
    paddingLeft: 46,
  },
  timeCol: {
    position: 'absolute',
    left: 0,
    top: 19,
    width: 34,
    textAlign: 'right',
    fontFamily: FONTS.semiBold,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  compactTimeCol: {
    width: 30,
    fontSize: 10,
  },
  timeColAnytime: {
    fontSize: 9,
    fontFamily: FONTS.medium,
  },
  dashedTrack: {
    position: 'absolute',
    left: 41,
    top: 0,
    bottom: 0,
    width: 2,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
  },
  compactTrackLeft: {
    left: 36,
  },
  mintTrackContainer: {
    position: 'absolute',
    left: 41,
    top: 0,
    bottom: 0,
    width: 2,
    overflow: 'hidden',
  },
  mintTrackFill: {
    width: 2,
    borderRadius: 1,
  },
  railDotWrap: {
    position: 'absolute',
    left: 36.5,
    top: 22,
    zIndex: 2,
  },
  compactRailDotWrap: {
    left: 31.5,
  },
  railDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
  },
  internalIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    flexShrink: 0,
  },
  compactInternalIconBox: {
    width: 33,
    height: 33,
    borderRadius: 11,
  },
  nodeStatusBadge: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: 22,
    paddingHorizontal: 11,
    paddingVertical: 10.5,
  },
  compactCard: {
    paddingHorizontal: 10,
    paddingVertical: 9.5,
  },
  podAccentBar: {
    width: 3.5,
    height: 22,
    borderRadius: 999,
    flexShrink: 0,
  },
  cardShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  cardMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  habitTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  metaText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    flexShrink: 1,
    fontVariant: ['tabular-nums'],
  },
  streakMeta: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  podInlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
    height: 17,
    paddingHorizontal: 5,
    borderRadius: 999,
    flexShrink: 0,
  },
  podInlineText: {
    fontFamily: FONTS.bold,
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionTarget: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleDone: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCirclePending: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.75,
  },
  counterMinimalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  incrementCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBadge: {
    gap: 4,
  },
  counterText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  counterDoneText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    paddingRight: 2,
  },
  missedText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    opacity: 0.75,
    paddingRight: 2,
  },
  menuTrigger: {
    width: 24,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barTrack: {
    height: 4.5,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 8,
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
});

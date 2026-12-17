import React, { useEffect, useRef, useState } from 'react';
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
import { Check, Lock, Moon, MoreVertical, Plus } from 'lucide-react-native';
import { Habit, HabitLog, Language } from '../types/habit';
import { FONTS, getGlassCardStyle, getPastel, RADII, ThemePalette } from '../theme/tokens';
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
  streak: number;
  theme: ThemePalette;
  language: Language;
  onPressCard: () => void;
  onToggleCheckin: () => void;
  onIncrement: () => void;
  onToggleSkip: () => void;
  onOpenOptions: () => void;
}

export const TimelineHabitRow: React.FC<TimelineHabitRowProps> = ({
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
  streak,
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
  const [focusedAction, setFocusedAction] = useState<'node' | 'increment' | 'menu' | null>(null);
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

  // Vertical progress line draws top-to-bottom (0 -> 100%)
  const lineAnim = useRef(new Animated.Value(isDone ? 100 : 0)).current;
  const nodeScale = useRef(new Animated.Value(1)).current;
  const barAnim = useRef(new Animated.Value(pct)).current;
  const prevDoneRef = useRef(isDone);

  useEffect(() => {
    Animated.timing(lineAnim, {
      toValue: isDone ? 100 : 0,
      duration: 460,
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
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [pct, barAnim]);

  const timeSub = slot
    ? `${slot.time}${habit.type === 'counter' ? ` · ${target} ${habit.unit}` : ''}`
    : habit.timeOfDay === 'Anytime'
      ? habit.type === 'counter'
        ? `${habit.target} ${habit.unit}`
        : dict.Anytime
      : `${habit.time || '08:00'} · ${habit.duration || 15} ${dict.minUnit}`;

  const renderNode = () => {
    if (isFuture) {
      return (
        <View
          style={[
            styles.futureNode,
            { backgroundColor: theme.bg, borderColor: theme.lineMuted },
          ]}
        />
      );
    }

    if (isPast) {
      // Strictly non-interactive history node
      if (isDone) {
        return (
          <View style={styles.nodeWrapper}>
            <View style={[styles.doneNode, { backgroundColor: nodeFill }]}>
              <Check size={13} color="#FFFFFF" strokeWidth={3} />
            </View>
          </View>
        );
      }
      if (isSkipped) {
        return (
          <View style={styles.nodeWrapper}>
            <View
              style={[
                styles.pendingNode,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.textSecondary,
                  borderStyle: 'dashed',
                },
              ]}
            >
              <Moon size={11} color={theme.textSecondary} strokeWidth={2.2} />
            </View>
          </View>
        );
      }
      return (
        <View style={styles.nodeWrapper}>
          <View
            style={[
              styles.pendingNode,
              {
                backgroundColor: theme.bg,
                borderColor: theme.lineMuted,
                borderWidth: 2,
              },
            ]}
          />
        </View>
      );
    }

    if (isTimeLocked && !isDone) {
      return (
        <View style={styles.nodeWrapper}>
          <View style={[styles.pendingNode, { backgroundColor: theme.card, borderColor: theme.lineMuted }]}>
            <Lock size={11} color={theme.textSecondary} strokeWidth={2} />
          </View>
        </View>
      );
    }

    // Today — interactive nodes
    const nodePressStyle = ({ pressed }: { pressed: boolean }) => [
      styles.nodeTarget,
      {
        borderColor: focusedAction === 'node' ? theme.brand : 'transparent',
        backgroundColor: pressed ? theme.brandLight : 'transparent',
      },
    ];
    const nodeFocusProps = {
      onFocus: () => setFocusedAction('node'),
      onBlur: () => setFocusedAction(null),
    };
    if (isDone) {
      const doneMark = (
        <Animated.View
          style={[
            styles.doneNode,
            { backgroundColor: nodeFill, transform: [{ scale: nodeScale }] },
          ]}
        >
          <Check size={13} color="#FFFFFF" strokeWidth={3} />
        </Animated.View>
      );
      return isCounter || isTimeLocked ? (
        <View style={styles.nodeWrapper}>{doneMark}</View>
      ) : (
        <Pressable
          {...nodeFocusProps}
          accessibilityRole="checkbox"
          accessibilityLabel={actionName}
          accessibilityHint={dict.uncheckHabitLabel(actionName)}
          accessibilityState={{ checked: true }}
          onPress={onToggleCheckin}
          style={nodePressStyle}
        >
          {doneMark}
        </Pressable>
      );
    }
    if (isSkipped) {
      return (
        <Pressable
          {...nodeFocusProps}
          accessibilityRole="button"
          accessibilityLabel={dict.resumeHabitLabel(habit.name)}
          onPress={onToggleSkip}
          style={nodePressStyle}
        >
          <View
            style={[
              styles.pendingNode,
              {
                backgroundColor: theme.card,
                borderColor: theme.textSecondary,
                borderStyle: 'dashed',
              },
            ]}
          >
            <Moon size={11} color={theme.textSecondary} strokeWidth={2.2} />
          </View>
        </Pressable>
      );
    }
    return (
      <Pressable
        {...nodeFocusProps}
        accessibilityRole={isCounter ? 'button' : 'checkbox'}
        accessibilityLabel={isCounter ? dict.completeHabitLabel(actionName) : actionName}
        accessibilityState={isCounter ? undefined : { checked: false }}
        onPress={onToggleCheckin}
        style={nodePressStyle}
      >
        <View
          style={[
            styles.pendingNode,
            {
              backgroundColor: theme.card,
              borderColor: isNextUp ? theme.brand : theme.textSecondary,
            },
          ]}
        />
      </Pressable>
    );
  };

  const renderRightControl = () => {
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
          <View style={[styles.restPill, { backgroundColor: theme.surfaceSubtle }]}>
            <Text style={[styles.restPillText, { color: theme.textSecondary }]}>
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
              { color: isDone ? theme.mint : theme.textSecondary },
            ]}
          >
            {log.value}/{target}
          </Text>
        );
      }
      if (!isDone && !(slot && slotHasUnassignedProgress)) {
        return (
          <Text style={[styles.missedText, { color: theme.textSecondary }]}>
            {dict.dayMissed}
          </Text>
        );
      }
      return null;
    }

    // Today — interactive controls
    if (isSkipped) {
      return (
        <View style={[styles.restPill, { backgroundColor: theme.surfaceSubtle }]}>
          <Text style={[styles.restPillText, { color: theme.textSecondary }]}>
            {dict.restDay}
          </Text>
        </View>
      );
    }

    if (waitUntil && !isDone) {
      return (
        <Text
          accessibilityLabel={`${dict.habitNotDue}. ${dict.habitOpensAt(waitUntil)}`}
          style={[
            styles.waitingBadge,
            { backgroundColor: theme.surfaceSubtle, color: theme.textPrimary },
          ]}
        >
          {dict.habitNotDue}
        </Text>
      );
    }

    if (!isCounter) return null;

    return (
      <View
        style={[
          styles.counterControl,
          isDone && styles.counterBadge,
          { backgroundColor: isDone ? theme.brandLight : theme.surfaceSubtle },
        ]}
      >
        {isDone && <Check size={13} color={theme.brand} strokeWidth={2.5} />}
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.counterText, { color: isDone ? theme.brand : theme.textPrimary }]}
        >
          {log.value}/{target}
        </Text>
        {!isDone && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={dict.incrementHabitLabel(actionName)}
            onFocus={() => setFocusedAction('increment')}
            onBlur={() => setFocusedAction(null)}
            onPress={(event) => {
              event.stopPropagation();
              if (log.value + 1 >= target) setFocusedAction(null);
              onIncrement();
            }}
            style={styles.incrementTarget}
          >
            {({ pressed }) => (
              <View style={[
                styles.incrementButton,
                {
                  borderColor: focusedAction === 'increment' ? theme.brand : 'transparent',
                  backgroundColor: pressed ? theme.surfaceHover : theme.brandLight,
                },
              ]}>
                <Plus size={16} color={theme.brand} strokeWidth={2.5} />
              </View>
            )}
          </Pressable>
        )}
      </View>
    );
  };

  const webCardTransition =
    Platform.OS === 'web'
      ? ({ transition: 'transform 180ms ease, opacity 220ms ease' } as object)
      : undefined;

  return (
    <View style={styles.rowContainer}>
      {/* Dashed vertical track */}
      <View style={[styles.dashedTrack, { borderColor: theme.lineMuted }]} />

      {/* Animated Mint vertical progress line flowing top -> bottom */}
      <View style={styles.mintTrackContainer} pointerEvents="none">
        <Animated.View
          style={[
            styles.mintTrackFill,
            {
              backgroundColor: theme.mint,
              height: lineAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>

      {renderNode()}

      <Pressable
        onPress={onPressCard}
        style={({ pressed }) => [
          styles.card,
          compact && styles.compactCard,
          webCardTransition,
          {
            backgroundColor: theme.card,
            opacity: isSkipped ? 0.6 : isPast && !isDone ? 0.85 : pressed ? 0.94 : 1,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getGlassCardStyle(theme),
        ]}
      >
        <View style={styles.cardMain}>
          <View style={[styles.leftGroup, compact && styles.compactLeftGroup]}>
            <View style={[styles.iconBox, compact && styles.compactIconBox, { backgroundColor: pastel.bg }]}>
              <HabitIcon name={habit.icon} size={19} color={pastel.fg} />
            </View>
            <View style={styles.titleBlock}>
              <Text
                numberOfLines={1}
                style={[
                  styles.habitTitle,
                  { color: theme.textPrimary, opacity: isDone ? 0.68 : 1 },
                ]}
              >
                {habit.name}
              </Text>
              <View style={styles.metaRow}>
                <Text numberOfLines={1} style={[styles.metaText, { color: theme.textSecondary }]}>
                  {timeSub}
                </Text>
                {!isReadOnly && !slot && (
                  <Text style={[styles.streakMeta, { color: theme.amber }]}>
                    · {dict.streakShort(streak)}
                  </Text>
                )}
              </View>
            </View>
          </View>

          <View style={styles.rightGroup}>
            {renderRightControl()}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={dict.habitOptionsLabel(actionName)}
              onPress={(event) => {
                event.stopPropagation();
                onOpenOptions();
              }}
              onFocus={() => setFocusedAction('menu')}
              onBlur={() => setFocusedAction(null)}
              style={[
                styles.menuTrigger,
                { borderColor: focusedAction === 'menu' ? theme.brand : 'transparent' },
              ]}
            >
              <MoreVertical size={16} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Smooth animated counter progress bar (stays mounted through 100% completion!) */}
        {isCounter && !isFuture && !isSkipped && (
          <View style={[styles.barTrack, { backgroundColor: theme.surfaceSubtle }]}>
            <Animated.View
              style={[
                styles.barFill,
                {
                  backgroundColor: isDone ? theme.mint : theme.brand,
                  opacity: isDone ? 0.65 : 1,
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
    </View>
  );
};

const styles = StyleSheet.create({
  rowContainer: {
    position: 'relative',
    paddingLeft: 36,
    paddingBottom: 10,
  },
  dashedTrack: {
    position: 'absolute',
    left: 13,
    top: 0,
    bottom: 0,
    width: 2,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
  },
  mintTrackContainer: {
    position: 'absolute',
    left: 13,
    top: 0,
    bottom: 0,
    width: 2,
    overflow: 'hidden',
  },
  mintTrackFill: {
    width: 2,
    borderRadius: 1,
  },
  nodeWrapper: {
    position: 'absolute',
    left: 2,
    top: 19,
    zIndex: 2,
  },
  nodeTarget: {
    position: 'absolute',
    left: -8,
    top: 9,
    zIndex: 2,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneNode: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingNode: {
    width: 22,
    height: 22,
    borderRadius: 11,
    marginLeft: 1,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  futureNode: {
    position: 'absolute',
    left: 5,
    top: 21,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderStyle: 'dashed',
    zIndex: 2,
  },
  card: {
    borderRadius: RADII.card,
    padding: 14,
  },
  compactCard: {
    paddingHorizontal: 10,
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
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  compactLeftGroup: {
    gap: 7,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactIconBox: {
    width: 32,
    height: 32,
    borderRadius: 11,
  },
  titleBlock: {
    flex: 1,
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
  waitingBadge: {
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    lineHeight: 16,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  incrementTarget: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  incrementButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterControl: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 9,
    borderRadius: 18,
  },
  counterBadge: {
    minHeight: 30,
    paddingHorizontal: 9,
    gap: 4,
  },
  counterText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  counterDoneText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    paddingRight: 4,
  },
  missedText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    opacity: 0.75,
    paddingRight: 4,
  },
  restPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  restPillText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
  },
  menuTrigger: {
    width: 44,
    height: 44,
    borderWidth: 2,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barTrack: {
    marginTop: 10,
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
});

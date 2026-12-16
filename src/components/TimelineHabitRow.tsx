import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Check, Circle, Clock, Moon, MoreVertical, Plus } from 'lucide-react-native';
import { Habit, HabitLog, Language } from '../types/habit';
import { FONTS, getGlassCardStyle, getPastel, RADII, ThemePalette } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { getNowTimeStr } from '../utils/dates';
import { getAnytimeSplitSlots } from '../utils/schedule';
import { HabitIcon } from './HabitIcon';

interface TimelineHabitRowProps {
  habit: Habit;
  log: HabitLog;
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

  const pct =
    habit.type === 'counter'
      ? Math.min(100, Math.round((log.value / habit.target) * 100))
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

  const timeSub =
    habit.timeOfDay === 'Anytime'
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
            <View style={[styles.doneNode, { backgroundColor: theme.mint }]}>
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

    // Today — interactive nodes
    if (isDone) {
      return (
        <Pressable onPress={onToggleCheckin} style={styles.nodeWrapper}>
          <Animated.View
            style={[
              styles.doneNode,
              { backgroundColor: theme.mint, transform: [{ scale: nodeScale }] },
            ]}
          >
            <Check size={13} color="#FFFFFF" strokeWidth={3} />
          </Animated.View>
        </Pressable>
      );
    }
    if (isSkipped) {
      return (
        <Pressable onPress={onToggleSkip} style={styles.nodeWrapper}>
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
        onPress={habit.type === 'checkin' ? onToggleCheckin : onIncrement}
        style={styles.nodeWrapper}
      >
        <View
          style={[
            styles.pendingNode,
            {
              backgroundColor: theme.card,
              borderColor: isNextUp ? theme.brand : theme.lineMuted,
              borderWidth: 2.5,
            },
          ]}
        />
      </Pressable>
    );
  };

  const renderRightControl = () => {
    if (isFuture) {
      if (habit.type === 'counter') {
        return (
          <Text style={[styles.counterDoneText, { color: theme.textSecondary }]}>
            {habit.target} {habit.unit}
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
      if (habit.type === 'counter') {
        return (
          <Text
            style={[
              styles.counterDoneText,
              { color: isDone ? theme.mint : theme.textSecondary },
            ]}
          >
            {log.value}/{habit.target}
          </Text>
        );
      }
      if (!isDone) {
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

    if (habit.type === 'checkin') {
      if (isDone) return null;
      return (
        <Pressable
          onPress={onToggleCheckin}
          style={({ pressed }) => [
            styles.actionBtn,
            { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.75 : 1 },
          ]}
        >
          <Circle size={17} color={theme.textSecondary} strokeWidth={2} />
        </Pressable>
      );
    }

    if (isDone) {
      return (
        <Text style={[styles.counterDoneText, { color: theme.mint }]}>
          {log.value}/{habit.target}
        </Text>
      );
    }

    return (
      <View style={styles.counterControl}>
        <Text style={[styles.counterText, { color: theme.textPrimary }]}>
          {log.value}/{habit.target}
        </Text>
        <Pressable
          onPress={onIncrement}
          style={({ pressed }) => [
            styles.actionBtn,
            { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.75 : 1 },
          ]}
        >
          <Plus size={17} color={theme.brand} strokeWidth={2.5} />
        </Pressable>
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
          <View style={styles.leftGroup}>
            <View style={[styles.iconBox, { backgroundColor: pastel.bg }]}>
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
                <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                  {timeSub}
                </Text>
                {!isReadOnly && (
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
              onPress={onOpenOptions}
              hitSlop={6}
              style={styles.menuTrigger}
            >
              <MoreVertical size={16} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Evenly split time-slot checkpoints for Anytime habits */}
        {(() => {
          const splitSlots = getAnytimeSplitSlots(habit);
          if (splitSlots.length === 0 || isSkipped) return null;
          const nowStr = getNowTimeStr();
          const doneSlotCount = isDone
            ? splitSlots.length
            : habit.type === 'counter'
            ? Math.min(splitSlots.length, log.value)
            : 0;
          return (
            <View style={styles.slotChipsWrap}>
              {splitSlots.map((slot, idx) => {
                const slotDone = !isFuture && idx < doneSlotCount;
                const isNextSlot = !isReadOnly && !isDone && idx === doneSlotCount;
                const isDueNow = isNextSlot && slot <= nowStr;
                const chipBg = slotDone
                  ? theme.mintSoft
                  : isDueNow
                  ? theme.amberSoft
                  : isNextSlot
                  ? theme.brandLight
                  : theme.surfaceSubtle;
                const chipColor = slotDone
                  ? theme.mint
                  : isDueNow
                  ? theme.amber
                  : isNextSlot
                  ? theme.brand
                  : theme.textSecondary;

                const content = (
                  <View
                    style={[
                      styles.slotChip,
                      {
                        backgroundColor: chipBg,
                        borderWidth: isDueNow ? 1 : 0,
                        borderColor: isDueNow ? theme.amber : 'transparent',
                      },
                    ]}
                  >
                    {slotDone ? (
                      <Check size={10} color={chipColor} strokeWidth={3} />
                    ) : (
                      <Clock size={10} color={chipColor} strokeWidth={2.2} />
                    )}
                    <Text style={[styles.slotChipText, { color: chipColor }]}>
                      {slot}
                    </Text>
                  </View>
                );

                if (isNextSlot) {
                  return (
                    <Pressable
                      key={`${slot}_${idx}`}
                      onPress={(e) => {
                        e.stopPropagation();
                        if (habit.type === 'counter') onIncrement();
                        else onToggleCheckin();
                      }}
                    >
                      {content}
                    </Pressable>
                  );
                }

                return <View key={`${slot}_${idx}`}>{content}</View>;
              })}
            </View>
          );
        })()}

        {/* Smooth animated counter progress bar (stays mounted through 100% completion!) */}
        {habit.type === 'counter' && !isFuture && !isSkipped && (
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
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontVariant: ['tabular-nums'],
  },
  streakMeta: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  counterText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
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
    width: 28,
    height: 36,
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
  slotChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  slotChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  slotChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
});

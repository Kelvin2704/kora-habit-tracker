import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Circle, Moon, MoreVertical, Plus } from 'lucide-react-native';
import { Habit, HabitLog } from '../types/habit';
import { FONTS, getPastel, RADII, ThemePalette } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { Language } from '../types/habit';
import { HabitIcon } from './HabitIcon';

interface TimelineHabitRowProps {
  habit: Habit;
  log: HabitLog;
  isDone: boolean;
  isSkipped: boolean;
  isNextUp: boolean;
  isFuture: boolean;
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
  const pct =
    habit.type === 'counter'
      ? Math.min(100, Math.round((log.value / habit.target) * 100))
      : isDone
      ? 100
      : 0;

  const lineAnim = useRef(new Animated.Value(isDone ? 1 : 0)).current;
  const nodeScale = useRef(new Animated.Value(1)).current;
  const barAnim = useRef(new Animated.Value(pct)).current;

  useEffect(() => {
    Animated.timing(lineAnim, {
      toValue: isDone ? 1 : 0,
      duration: 380,
      useNativeDriver: true,
    }).start();

    if (isDone) {
      nodeScale.setValue(0.75);
      Animated.spring(nodeScale, {
        toValue: 1,
        useNativeDriver: true,
        damping: 12,
        stiffness: 240,
      }).start();
    }
  }, [isDone, lineAnim, nodeScale]);

  useEffect(() => {
    Animated.timing(barAnim, {
      toValue: pct,
      duration: 380,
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
        <Text style={[styles.counterDoneText, { color: theme.textSecondary }]}>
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

  return (
    <View style={styles.rowContainer}>
      {/* Dashed vertical track */}
      <View style={[styles.dashedTrack, { borderColor: theme.lineMuted }]} />
      {/* Animated Mint fill overlay */}
      <Animated.View
        style={[
          styles.mintTrack,
          {
            backgroundColor: theme.mint,
            transform: [{ scaleY: lineAnim }],
          },
        ]}
      />
      {renderNode()}

      <Pressable
        onPress={onPressCard}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: theme.card,
            opacity: isSkipped ? 0.6 : pressed ? 0.94 : 1,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
          !theme.isDark && styles.cardShadow,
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
                  { color: theme.textPrimary, opacity: isDone ? 0.65 : 1 },
                ]}
              >
                {habit.name}
              </Text>
              <View style={styles.metaRow}>
                <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                  {timeSub}
                </Text>
                {!isFuture && (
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

        {habit.type === 'counter' && !isFuture && !isSkipped && !isDone && (
          <View style={[styles.barTrack, { backgroundColor: theme.surfaceSubtle }]}>
            <Animated.View
              style={[
                styles.barFill,
                {
                  backgroundColor: theme.brand,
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
  mintTrack: {
    position: 'absolute',
    left: 13,
    top: 0,
    bottom: 0,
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
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
});

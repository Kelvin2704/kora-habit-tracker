import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Pause, Play, Plus, RotateCcw, X } from 'lucide-react-native';
import { Habit } from '../types/habit';
import { useKora, useKoraNowTime } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getOutlinedBrandStyle,
  getPastel,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { isTodayDate } from '../utils/dates';
import { getHabitLockedUntil, HabitSlot, isHabitLogComplete } from '../utils/schedule';
import { HabitIcon } from './HabitIcon';

export interface FocusTarget {
  habit: Habit;
  slot?: HabitSlot;
}

interface FocusTimerModalProps {
  target: FocusTarget | null;
  onClose: () => void;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FocusTimerModal: React.FC<FocusTimerModalProps> = ({ target, onClose }) => {
  const nowTime = useKoraNowTime();
  const {
    state,
    theme,
    selectedDateKey,
    getLog,
    toggleCheckin,
    incrementHabit,
    changeHabitSlot,
  } = useKora();

  const dict = getDict(state.settings.language);
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const arcId = `ftArc_${rawUid}`;

  const defaultMinutes = Math.max(1, target?.habit.duration || 10);
  const [totalSec, setTotalSec] = useState(defaultMinutes * 60);
  const [remainingSec, setRemainingSec] = useState(defaultMinutes * 60);
  const [running, setRunning] = useState(false);

  const endAtRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const breathAnim = useRef(new Animated.Value(0)).current;

  // Reset state whenever a new target opens
  useEffect(() => {
    if (!target) {
      setRunning(false);
      endAtRef.current = null;
      completedRef.current = false;
      return;
    }
    const mins = Math.max(1, target.habit.duration || 10);
    setTotalSec(mins * 60);
    setRemainingSec(mins * 60);
    setRunning(false);
    endAtRef.current = null;
    completedRef.current = false;
  }, [target]);

  // Breathing pulse while timer runs
  useEffect(() => {
    if (!running) {
      breathAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathAnim, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathAnim, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [running, breathAnim]);

  const finishAndRecord = () => {
    if (!target || completedRef.current) return;
    completedRef.current = true;
    setRunning(false);
    endAtRef.current = null;

    const { habit, slot } = target;
    const canLogToday = isTodayDate(selectedDateKey) && !habit.archived;
    const lockedUntil = canLogToday ? getHabitLockedUntil(habit, nowTime, slot?.time) : 'locked';

    onClose();

    if (canLogToday && !lockedUntil) {
      const log = getLog(selectedDateKey, habit.id);
      const alreadyDone = isHabitLogComplete(habit, log);
      setTimeout(() => {
        if (slot) {
          changeHabitSlot(habit.id, slot.time, habit.type === 'counter' ? 1 : 'toggle');
        } else if (habit.type === 'checkin') {
          if (!alreadyDone) toggleCheckin(habit.id);
        } else {
          incrementHabit(habit.id, 1);
        }
      }, 95);
    }
  };

  // Drift-resistant wall-clock interval
  useEffect(() => {
    if (!running || !target) return;
    if (endAtRef.current === null) {
      endAtRef.current = Date.now() + remainingSec * 1000;
    }
    const interval = setInterval(() => {
      if (endAtRef.current === null) return;
      const secsLeft = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRemainingSec(secsLeft);
      if (secsLeft <= 0) {
        clearInterval(interval);
        finishAndRecord();
      }
    }, 250);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, target]);

  const durationChoices = useMemo(() => {
    const base = [5, 10, 15, 25];
    const custom = target?.habit.duration || 0;
    if (custom > 0 && !base.includes(custom)) {
      return [...base, custom].sort((a, b) => a - b);
    }
    return base;
  }, [target]);

  if (!target) return null;

  const { habit, slot } = target;
  const pastel = getPastel(habit.color, theme.isDark);
  const progress = totalSec > 0 ? Math.max(0, Math.min(1, remainingSec / totalSec)) : 0;
  const elapsedFraction = 1 - progress;

  const dialSize = 200;
  const cx = dialSize / 2;
  const cy = dialSize / 2;
  const radius = 76;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - elapsedFraction);
  const angleRad = (-90 + elapsedFraction * 360) * (Math.PI / 180);
  const knobX = cx + radius * Math.cos(angleRad);
  const knobY = cy + radius * Math.sin(angleRad);

  const haloScale = breathAnim.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1.07] });
  const isAtStart = !running && remainingSec === totalSec;
  const statusLabel = running
    ? dict.focusTimerActiveTag
    : isAtStart
    ? dict.focusTimerReadyTag
    : dict.focusTimerPausedTag;

  const handleTogglePlay = () => {
    if (running) {
      if (endAtRef.current !== null) {
        setRemainingSec(Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000)));
      }
      endAtRef.current = null;
      setRunning(false);
    } else {
      const baseSecs = remainingSec > 0 ? remainingSec : totalSec;
      setRemainingSec(baseSecs);
      endAtRef.current = Date.now() + baseSecs * 1000;
      setRunning(true);
    }
  };

  const handleReset = () => {
    setRunning(false);
    endAtRef.current = null;
    completedRef.current = false;
    setRemainingSec(totalSec);
  };

  const handleAddMinute = () => {
    setTotalSec((prev) => prev + 60);
    setRemainingSec((prev) => prev + 60);
    if (running && endAtRef.current !== null) {
      endAtRef.current += 60 * 1000;
    }
  };

  const handleSelectMinutes = (mins: number) => {
    if (running) return;
    setTotalSec(mins * 60);
    setRemainingSec(mins * 60);
    endAtRef.current = null;
  };

  return (
    <Modal visible={!!target} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.card, { backgroundColor: theme.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={[styles.habitBadge, { backgroundColor: pastel.bg }]}>
                <HabitIcon name={habit.icon} size={18} color={pastel.fg} strokeWidth={2.1} />
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={[styles.habitName, { color: theme.textPrimary }]}>
                  {habit.name}
                </Text>
                <Text style={[styles.habitMeta, { color: theme.textSecondary }]}>
                  {slot ? `${slot.time} · ` : ''}
                  {Math.round(totalSec / 60)} {dict.minUnit}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.surfaceSubtle }]}
            >
              <X size={17} color={theme.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </View>

          {/* Precision Watch-Dial SVG */}
          <View style={styles.dialContainer}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.innerHalo,
                {
                  backgroundColor: theme.brandLight,
                  transform: [{ scale: haloScale }],
                },
              ]}
            />
            <Svg width={dialSize} height={dialSize} viewBox={`0 0 ${dialSize} ${dialSize}`} fill="none">
              <Defs>
                <SvgGradient id={arcId} x1="20" y1="20" x2="180" y2="180" gradientUnits="userSpaceOnUse">
                  <Stop offset="0%" stopColor={theme.brandGradient[0]} />
                  <Stop offset="100%" stopColor={theme.brandGradient[1]} />
                </SvgGradient>
              </Defs>

              {/* Outer watch tick ring */}
              <Circle
                cx={cx}
                cy={cy}
                r={90}
                stroke={theme.lineMuted}
                strokeWidth={2}
                strokeDasharray="2 7"
              />
              {/* Track ring */}
              <Circle
                cx={cx}
                cy={cy}
                r={radius}
                stroke={theme.surfaceSubtle}
                strokeWidth={11}
              />
              {/* Elapsed progress arc */}
              <Circle
                cx={cx}
                cy={cy}
                r={radius}
                stroke={`url(#${arcId})`}
                strokeWidth={11}
                strokeLinecap="round"
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={strokeDashoffset}
                transform={`rotate(-90 ${cx} ${cy})`}
              />
              {/* Glowing end-cap indicator */}
              {elapsedFraction > 0.01 && (
                <Circle
                  cx={knobX}
                  cy={knobY}
                  r={7}
                  fill="#FFFFFF"
                  stroke={theme.brand}
                  strokeWidth={3.5}
                />
              )}
            </Svg>

            <View pointerEvents="none" style={styles.clockCenterOverlay}>
              <View
                style={[
                  BADGE_XS,
                  styles.statusBadge,
                  { backgroundColor: running ? theme.brandLight : theme.surfaceSubtle },
                ]}
              >
                <Text
                  style={[
                    BADGE_XS_TEXT,
                    { color: running ? theme.brand : theme.textSecondary },
                  ]}
                >
                  {statusLabel}
                </Text>
              </View>
              <Text style={[styles.clockDigits, { color: theme.textPrimary }]}>
                {formatClock(remainingSec)}
              </Text>
            </View>
          </View>

          {/* Preset Duration Chips (only editable while paused at start or paused) */}
          <View style={styles.presetRow}>
            {durationChoices.map((mins) => {
              const selected = Math.round(totalSec / 60) === mins && remainingSec === totalSec;
              return (
                <Pressable
                  key={mins}
                  disabled={running}
                  onPress={() => handleSelectMinutes(mins)}
                  style={({ pressed }) => [
                    styles.presetChip,
                    WEB_EASE_TRANSITION,
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    {
                      backgroundColor: selected ? theme.brandLight : theme.surfaceSubtle,
                      borderColor: selected ? theme.brand : 'transparent',
                      opacity: running ? 0.45 : pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: selected ? theme.brand : theme.textSecondary },
                    ]}
                  >
                    {dict.focusTimerMinutesPick(mins)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Primary Controls */}
          <View style={styles.controlsRow}>
            <Pressable
              onPress={handleReset}
              style={({ pressed }) => [
                styles.roundSubBtn,
                WEB_EASE_TRANSITION,
                { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.75 : 1 },
              ]}
            >
              <RotateCcw size={17} color={theme.textPrimary} strokeWidth={2.2} />
            </Pressable>

            <Pressable onPress={handleTogglePlay} style={{ flex: 1 }}>
              <LinearGradient
                colors={theme.brandGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.playBtn}
              >
                {running ? (
                  <Pause size={18} color="#FFFFFF" strokeWidth={2.4} />
                ) : (
                  <Play size={18} color="#FFFFFF" strokeWidth={2.4} />
                )}
                <Text style={styles.playText}>
                  {running
                    ? dict.focusTimerPause
                    : isAtStart
                    ? dict.focusTimerStart
                    : dict.focusTimerResume}
                </Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              onPress={handleAddMinute}
              style={({ pressed }) => [
                styles.plusMinBtn,
                WEB_EASE_TRANSITION,
                { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.75 : 1 },
              ]}
            >
              <Plus size={14} color={theme.textPrimary} strokeWidth={2.4} />
              <Text style={[styles.plusMinText, { color: theme.textPrimary }]}>
                {dict.focusTimerMinutesPick(1)}
              </Text>
            </Pressable>
          </View>

          {/* Complete & Check-In Early CTA */}
          <Pressable
            onPress={finishAndRecord}
            style={({ pressed }) => [
              styles.finishEarlyBtn,
              getOutlinedBrandStyle(theme),
              WEB_EASE_TRANSITION,
              { opacity: pressed ? 0.78 : 1 },
            ]}
          >
            <Check size={16} color={theme.brand} strokeWidth={2.5} />
            <Text style={[styles.finishEarlyText, { color: theme.brand }]}>
              {dict.focusTimerFinishNow}
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 14, 12, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.25,
    shadowRadius: 28,
    elevation: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  habitBadge: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitName: {
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  habitMeta: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
    position: 'relative',
  },
  innerHalo: {
    position: 'absolute',
    width: 124,
    height: 124,
    borderRadius: 62,
    opacity: 0.5,
  },
  clockCenterOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    marginBottom: 4,
  },
  clockDigits: {
    fontFamily: FONTS.extraBold,
    fontSize: 34,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: 16,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  presetText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  roundSubBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    height: 46,
    borderRadius: RADII.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  playText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  plusMinBtn: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  plusMinText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
  },
  finishEarlyBtn: {
    height: 42,
    borderRadius: RADII.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  finishEarlyText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
});

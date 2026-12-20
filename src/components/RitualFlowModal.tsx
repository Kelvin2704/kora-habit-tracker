import React, { useEffect, useRef, useState } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowRight,
  Check,
  Link2,
  Pause,
  Play,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react-native';
import { Habit } from '../types/habit';
import { HabitSlot, isHabitLogComplete } from '../utils/schedule';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getBlurBackdropStyle,
  getPastel,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { HabitIcon } from './HabitIcon';
import { MedalCompleteGraphic } from './CelebrationGraphics';

export interface RitualQueueItem {
  habit: Habit;
  slot?: HabitSlot;
}

interface RitualFlowModalProps {
  visible: boolean;
  items: RitualQueueItem[];
  onClose: () => void;
}

function formatMMSS(secs: number): string {
  const s = Math.max(0, Math.ceil(secs));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const RitualFlowModal: React.FC<RitualFlowModalProps> = ({
  visible,
  items,
  onClose,
}) => {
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
  const [stepIdx, setStepIdx] = useState(0);
  const [completedSteps, setCompletedSteps] = useState(0);
  const [finished, setFinished] = useState(false);
  const [running, setRunning] = useState(false);
  const [remainingSec, setRemainingSec] = useState(300);

  const stepOpacity = useRef(new Animated.Value(1)).current;

  const currentItem = items[stepIdx];

  useEffect(() => {
    if (!visible) return;
    setStepIdx(0);
    setCompletedSteps(0);
    setFinished(false);
    setRunning(false);
    if (items[0]) {
      setRemainingSec(Math.max(1, items[0].habit.duration || 5) * 60);
    }
  }, [visible, items]);

  useEffect(() => {
    if (!visible || finished || !currentItem) return;
    setRunning(false);
    setRemainingSec(Math.max(1, currentItem.habit.duration || 5) * 60);
    stepOpacity.setValue(0.35);
    Animated.timing(stepOpacity, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [stepIdx, visible, finished, currentItem, stepOpacity]);

  useEffect(() => {
    if (!running || !visible || finished) return;
    const iv = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [running, visible, finished]);

  if (!visible || items.length === 0) return null;

  const advanceOrFinish = (didComplete: boolean) => {
    const nextDoneCount = completedSteps + (didComplete ? 1 : 0);
    setCompletedSteps(nextDoneCount);
    setRunning(false);
    if (stepIdx + 1 >= items.length) {
      setFinished(true);
    } else {
      setStepIdx((prev) => prev + 1);
    }
  };

  const handleCompleteCurrent = () => {
    if (!currentItem) return;
    const { habit, slot } = currentItem;
    const log = getLog(selectedDateKey, habit.id);
    if (!isHabitLogComplete(habit, log)) {
      if (slot) {
        changeHabitSlot(
          habit.id,
          slot.time,
          habit.type === 'counter' ? Math.max(1, slot.target - log.value) as 1 : 'toggle'
        );
      } else if (habit.type === 'checkin') {
        toggleCheckin(habit.id);
      } else {
        const remaining = Math.max(1, habit.target - log.value);
        incrementHabit(habit.id, remaining);
      }
    }
    advanceOrFinish(true);
  };

  const anchorHabit = currentItem?.habit.stackAfterHabitId
    ? state.habits.find((h) => h.id === currentItem.habit.stackAfterHabitId)
    : undefined;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={[styles.backdrop, getBlurBackdropStyle(theme.isDark)]}
        onPress={onClose}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.sheet, { backgroundColor: theme.card }]}
        >
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={[BADGE_XS, { backgroundColor: theme.brandLight }]}>
              <Sparkles size={12} color={theme.brand} strokeWidth={2.3} />
              <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                {dict.ritualTitle}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeBtn,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <X size={16} color={theme.textSecondary} strokeWidth={2.3} />
            </Pressable>
          </View>

          {finished ? (
            <View style={styles.finishedWrap}>
              <MedalCompleteGraphic size={116} />
              <Text style={[styles.finishedTitle, { color: theme.textPrimary }]}>
                {dict.ritualFinishedTitle}
              </Text>
              <Text style={[styles.finishedSub, { color: theme.textSecondary }]}>
                {dict.ritualFinishedSub(completedSteps || items.length)}
              </Text>
              <Pressable onPress={onClose} style={{ width: '100%', marginTop: 6 }}>
                <LinearGradient
                  colors={theme.brandGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.primaryBtn}
                >
                  <Text style={styles.primaryBtnText}>{dict.milestonesClose}</Text>
                </LinearGradient>
              </Pressable>
            </View>
          ) : currentItem ? (
            <Animated.View style={[styles.stepBody, { opacity: stepOpacity }]}>
              {/* Progress Segments */}
              <View style={styles.segmentsRow}>
                {items.map((item, idx) => (
                  <View
                    key={`${item.habit.id}_${idx}`}
                    style={[
                      styles.segmentBar,
                      {
                        backgroundColor:
                          idx < stepIdx
                            ? '#22C55E'
                            : idx === stepIdx
                            ? theme.brand
                            : theme.surfaceSubtle,
                      },
                    ]}
                  />
                ))}
              </View>

              <Text style={[styles.stepKicker, { color: theme.textSecondary }]}>
                {dict.ritualStepLabel(stepIdx + 1, items.length)}
              </Text>

              {(() => {
                const pastel = getPastel(currentItem.habit.color, theme.isDark);
                return (
                  <View style={styles.habitFocusCenter}>
                    <View
                      style={[
                        styles.iconCircle,
                        {
                          backgroundColor: pastel.bgStrong,
                          borderColor: pastel.border,
                        },
                      ]}
                    >
                      <HabitIcon
                        name={currentItem.habit.icon}
                        size={32}
                        color={pastel.fg}
                      />
                    </View>
                    <Text style={[styles.habitName, { color: theme.textPrimary }]}>
                      {currentItem.habit.name}
                    </Text>
                    <Text style={[styles.habitMeta, { color: theme.textSecondary }]}>
                      {currentItem.habit.type === 'counter'
                        ? `${currentItem.habit.target} ${currentItem.habit.unit}`
                        : `${currentItem.habit.duration || 10} ${dict.minUnit}`}
                    </Text>

                    {anchorHabit && (
                      <View
                        style={[
                          styles.stackHintPill,
                          { backgroundColor: theme.surfaceSubtle },
                        ]}
                      >
                        <Link2 size={12} color={theme.brand} strokeWidth={2.2} />
                        <Text
                          numberOfLines={1}
                          style={[styles.stackHintText, { color: theme.textSecondary }]}
                        >
                          {anchorHabit.name} → {currentItem.habit.name}
                        </Text>
                      </View>
                    )}

                    {/* Inline Timer Pill */}
                    <Pressable
                      onPress={() => setRunning((r) => !r)}
                      style={({ pressed }) => [
                        styles.timerPill,
                        WEB_EASE_TRANSITION,
                        Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                        {
                          backgroundColor: theme.surfaceSubtle,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                    >
                      {running ? (
                        <Pause size={15} color={theme.brand} strokeWidth={2.3} />
                      ) : (
                        <Play size={15} color={theme.brand} strokeWidth={2.3} />
                      )}
                      <Text style={[styles.timerClock, { color: theme.textPrimary }]}>
                        {formatMMSS(remainingSec)}
                      </Text>
                    </Pressable>
                  </View>
                );
              })()}

              {/* Actions */}
              <View style={styles.actionsCol}>
                <Pressable onPress={handleCompleteCurrent}>
                  <LinearGradient
                    colors={theme.brandGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.primaryBtn}
                  >
                    <Check size={17} color="#FFFFFF" strokeWidth={2.6} />
                    <Text style={styles.primaryBtnText}>
                      {stepIdx + 1 >= items.length
                        ? dict.ritualCompleteLast
                        : dict.ritualCompleteAndNext}
                    </Text>
                    {stepIdx + 1 < items.length && (
                      <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.4} />
                    )}
                  </LinearGradient>
                </Pressable>

                <Pressable
                  onPress={() => advanceOrFinish(false)}
                  style={({ pressed }) => [
                    styles.skipStepBtn,
                    WEB_EASE_TRANSITION,
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    {
                      backgroundColor: theme.surfaceSubtle,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <SkipForward size={14} color={theme.textSecondary} strokeWidth={2.2} />
                  <Text style={[styles.skipStepText, { color: theme.textSecondary }]}>
                    {dict.ritualSkipStep}
                  </Text>
                </Pressable>
              </View>
            </Animated.View>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  sheet: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 28,
    padding: 20,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.25,
    shadowRadius: 28,
    elevation: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBody: {
    gap: 14,
  },
  segmentsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  segmentBar: {
    flex: 1,
    height: 4,
    borderRadius: 999,
  },
  stepKicker: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    textAlign: 'center',
  },
  habitFocusCenter: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  habitName: {
    fontFamily: FONTS.extraBold,
    fontSize: 20,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  habitMeta: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  stackHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    maxWidth: '90%',
  },
  stackHintText: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
  },
  timerPill: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADII.pill,
  },
  timerClock: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  actionsCol: {
    gap: 8,
    marginTop: 4,
  },
  primaryBtn: {
    height: 46,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14.5,
  },
  skipStepBtn: {
    height: 40,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  skipStepText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
  },
  finishedWrap: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  finishedTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 22,
    letterSpacing: -0.4,
  },
  finishedSub: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    textAlign: 'center',
  },
});

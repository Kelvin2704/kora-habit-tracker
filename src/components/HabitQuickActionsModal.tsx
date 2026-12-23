import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Leaf, Minus, Moon, PauseCircle, Pencil, PlayCircle, Timer, Trash2 } from 'lucide-react-native';
import { Habit } from '../types/habit';
import { useKora, useKoraNowTime } from '../store/useKoraStore';
import { FONTS, getBlurBackdropStyle, RADII, WEB_EASE_TRANSITION } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { isTodayDate } from '../utils/dates';
import { getHabitLockedUntil, getSlotValue, HabitSlot, isHabitLogComplete } from '../utils/schedule';

interface HabitQuickActionsModalProps {
  habit: Habit | null;
  slot?: HabitSlot;
  onClose: () => void;
  onEdit: (habitId: string) => void;
  onRequestDelete: (habit: Habit) => void;
  onRequestRest: (habit: Habit) => void;
  onStartFocus?: (habit: Habit, slot?: HabitSlot) => void;
}

export const HabitQuickActionsModal: React.FC<HabitQuickActionsModalProps> = ({
  habit,
  slot,
  onClose,
  onEdit,
  onRequestDelete,
  onRequestRest,
  onStartFocus,
}) => {
  const nowTime = useKoraNowTime();
  const {
    state,
    theme,
    selectedDateKey,
    getLog,
    toggleSkipHabit,
    completeHabitLite,
    incrementHabit,
    changeHabitSlot,
    archiveHabit,
    restoreHabit,
  } = useKora();

  if (!habit) return null;

  const dict = getDict(state.settings.language);
  const canModifyLog = isTodayDate(selectedDateKey) && !habit.archived;
  const log = getLog(selectedDateKey, habit.id);
  const lockedUntil = getHabitLockedUntil(habit, nowTime, slot?.time);
  const isSlotOrHabitDone = slot
    ? getSlotValue(log, slot) >= slot.target
    : isHabitLogComplete(habit, log);
  const canDecrease = !lockedUntil && !log.skipped && habit.type === 'counter' &&
    (slot ? slot.target > 1 && getSlotValue(log, slot) > 0 : log.value > 0);

  return (
    <Modal visible={!!habit} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, getBlurBackdropStyle(theme.isDark)]} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: theme.surfaceHover }]} />
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {habit.name}{slot ? ` · ${slot.time}` : ''}
          </Text>

          <View style={styles.menuList}>
            {onStartFocus && canModifyLog && !lockedUntil && !log.skipped && !isSlotOrHabitDone && (
              <Pressable
                onPress={() => {
                  onClose();
                  setTimeout(() => onStartFocus(habit, slot), 70);
                }}
                style={({ pressed }) => [
                  styles.item,
                  {
                    backgroundColor: pressed ? theme.surfaceSubtle : 'transparent',
                  },
                ]}
              >
                <Timer size={18} color={theme.brand} strokeWidth={2.2} />
                <Text style={[styles.itemText, { color: theme.brand }]}>
                  {dict.focusTimerBtnShort(habit.duration || 10)}
                </Text>
              </Pressable>
            )}

            {canModifyLog && !lockedUntil && !log.skipped && !isSlotOrHabitDone && (
              <Pressable
                onPress={() => {
                  completeHabitLite(habit.id);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.item,
                  {
                    backgroundColor: pressed ? theme.surfaceSubtle : 'transparent',
                  },
                ]}
              >
                <Leaf size={18} color="#10B981" strokeWidth={2.2} />
                <Text style={[styles.itemText, { color: '#10B981' }]}>
                  {dict.liteModeQuickAction}
                </Text>
              </Pressable>
            )}

            {canModifyLog && (
              <Pressable
                onPress={() => {
                  onClose();
                  if (log.skipped) {
                    toggleSkipHabit(habit.id);
                  } else {
                    onRequestRest(habit);
                  }
                }}
                style={({ pressed }) => [
                  styles.item,
                  {
                    backgroundColor: pressed ? theme.surfaceSubtle : 'transparent',
                  },
                ]}
              >
                <Moon size={18} color={theme.textPrimary} strokeWidth={2} />
                <Text style={[styles.itemText, { color: theme.textPrimary }]}>
                  {log.skipped ? dict.undoRest : dict.skipRest}
                </Text>
              </Pressable>
            )}

            {canModifyLog && canDecrease && (
              <Pressable
                onPress={() => {
                  if (slot) changeHabitSlot(habit.id, slot.time, -1);
                  else incrementHabit(habit.id, -1);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.item,
                  {
                    backgroundColor: pressed ? theme.surfaceSubtle : 'transparent',
                  },
                ]}
              >
                <Minus size={18} color={theme.textPrimary} strokeWidth={2} />
                <Text style={[styles.itemText, { color: theme.textPrimary }]}>
                  {dict.decrease}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => {
                onClose();
                onEdit(habit.id);
              }}
              style={({ pressed }) => [
                styles.item,
                {
                  backgroundColor: pressed ? theme.surfaceSubtle : 'transparent',
                },
              ]}
            >
              <Pencil size={18} color={theme.textPrimary} strokeWidth={2} />
              <Text style={[styles.itemText, { color: theme.textPrimary }]}>
                {dict.editHabit}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                if (habit.archived) {
                  restoreHabit(habit.id);
                } else {
                  archiveHabit(habit.id);
                }
                onClose();
              }}
              style={({ pressed }) => [
                styles.item,
                WEB_EASE_TRANSITION,
                {
                  backgroundColor: pressed ? theme.surfaceSubtle : 'transparent',
                },
              ]}
            >
              {habit.archived ? (
                <PlayCircle size={18} color={theme.brand} strokeWidth={2} />
              ) : (
                <PauseCircle size={18} color={theme.textPrimary} strokeWidth={2} />
              )}
              <Text
                style={[
                  styles.itemText,
                  { color: habit.archived ? theme.brand : theme.textPrimary },
                ]}
              >
                {habit.archived ? dict.restoreHabit : dict.archiveHabit}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                onClose();
                onRequestDelete(habit);
              }}
              style={({ pressed }) => [
                styles.item,
                {
                  backgroundColor: pressed ? theme.surfaceSubtle : 'transparent',
                },
              ]}
            >
              <Trash2 size={18} color={theme.danger} strokeWidth={2} />
              <Text style={[styles.itemText, { color: theme.danger }]}>
                {dict.deleteHabit}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: RADII.sheet,
    borderTopRightRadius: RADII.sheet,
    padding: 16,
    paddingBottom: 24,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    paddingHorizontal: 8,
    marginBottom: 10,
  },
  menuList: {
    gap: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: RADII.input,
  },
  itemText: {
    fontFamily: FONTS.medium,
    fontSize: 15,
  },
});

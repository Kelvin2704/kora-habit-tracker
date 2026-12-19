import React, { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { HeartHandshake, Moon, PauseCircle, Trash2, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Habit } from '../types/habit';
import { useKora } from '../store/useKoraStore';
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
import { HabitIcon } from './HabitIcon';
import { MiniFlame } from './KoraLogo';

export type CareModalMode = 'delete' | 'rest';

interface HabitCareModalProps {
  visible: boolean;
  mode: CareModalMode;
  habit: Habit | null;
  onClose: (didConfirm?: boolean) => void;
}

export const HabitCareModal: React.FC<HabitCareModalProps> = ({
  visible,
  mode,
  habit,
  onClose,
}) => {
  const {
    state,
    theme,
    getHabitStreak,
    archiveHabit,
    deleteHabit,
    toggleSkipHabit,
  } = useKora();

  const dict = getDict(state.settings.language);
  const [selectedReasonId, setSelectedReasonId] = useState<string>('tired');

  useEffect(() => {
    if (visible) {
      setSelectedReasonId('tired');
    }
  }, [visible, habit?.id, mode]);

  if (!visible || !habit) return null;

  const userName = state.profile.name.trim();
  const pastel = getPastel(habit.color, theme.isDark);
  const streak = getHabitStreak(habit);
  const activeReason =
    dict.restReasons.find((r) => r.id === selectedReasonId) ?? dict.restReasons[0];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => onClose(false)}
    >
      <Pressable style={styles.backdrop} onPress={() => onClose(false)}>
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: theme.surfaceHover }]} />

          {/* Header row: habit pill + close */}
          <View style={styles.topRow}>
            <View style={styles.habitChip}>
              <View style={[styles.iconBox, { backgroundColor: pastel.bgStrong }]}>
                <HabitIcon name={habit.icon} size={17} color={pastel.fg} />
              </View>
              <Text
                numberOfLines={1}
                style={[styles.habitName, { color: theme.textPrimary }]}
              >
                {habit.name}
              </Text>
              {mode === 'delete' && streak > 0 && (
                <View style={[BADGE_XS, styles.streakBadge, { backgroundColor: theme.amberSoft }]}>
                  <MiniFlame size={11} color={theme.amber} />
                  <Text style={[BADGE_XS_TEXT, { color: theme.amber }]}>
                    {dict.streakShort(streak)}
                  </Text>
                </View>
              )}
              {mode === 'rest' && (
                <View style={[BADGE_XS, styles.streakBadge, { backgroundColor: theme.amberSoft }]}>
                  <Moon size={11} color={theme.amber} strokeWidth={2.3} />
                  <Text style={[BADGE_XS_TEXT, { color: theme.amber }]}>
                    {dict.restDay}
                  </Text>
                </View>
              )}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => onClose(false)}
              style={({ pressed }) => [
                styles.closeBtn,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <X size={16} color={theme.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </View>

          {mode === 'delete' ? (
            <>
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                {dict.deleteConfirmTitle(habit.name, userName)}
              </Text>
              <Text style={[styles.body, { color: theme.textSecondary }]}>
                {streak > 0
                  ? dict.deleteConfirmWithStreak(streak, userName)
                  : dict.deleteConfirmNoStreak(userName)}
              </Text>

              <View style={styles.actionsCol}>
                <Pressable
                  onPress={() => onClose(false)}
                  style={({ pressed }) => [
                    WEB_EASE_TRANSITION,
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    { opacity: pressed ? 0.88 : 1 },
                  ]}
                >
                  <LinearGradient
                    colors={['#E45735', '#F97316']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.primaryBtn}
                  >
                    <HeartHandshake size={17} color="#FFFFFF" strokeWidth={2.2} />
                    <Text style={styles.primaryBtnText}>{dict.deleteKeepBtn}</Text>
                  </LinearGradient>
                </Pressable>

                {!habit.archived && (
                  <Pressable
                    onPress={() => {
                      archiveHabit(habit.id);
                      onClose(true);
                    }}
                    style={({ pressed }) => [
                      styles.secondaryBtn,
                      WEB_EASE_TRANSITION,
                      Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                      getOutlinedBrandStyle(theme),
                      { opacity: pressed ? 0.76 : 1 },
                    ]}
                  >
                    <PauseCircle size={16} color={theme.brand} strokeWidth={2.2} />
                    <Text style={[styles.secondaryBtnText, { color: theme.brand }]}>
                      {dict.deletePauseInsteadBtn}
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => {
                    deleteHabit(habit.id);
                    onClose(true);
                  }}
                  style={({ pressed }) => [
                    styles.destructiveGhostBtn,
                    WEB_EASE_TRANSITION,
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    {
                      backgroundColor: pressed ? theme.surfaceSubtle : 'transparent',
                    },
                  ]}
                >
                  <Trash2 size={15} color={theme.danger} strokeWidth={2} />
                  <Text style={[styles.destructiveText, { color: theme.danger }]}>
                    {dict.deleteConfirmFinalBtn}
                  </Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                {dict.restCheckinTitle(userName)}
              </Text>
              <Text style={[styles.body, { color: theme.textSecondary }]}>
                {dict.restCheckinSub}
              </Text>

              <View style={styles.reasonWrap}>
                {dict.restReasons.map((reason) => {
                  const active = reason.id === activeReason.id;
                  return (
                    <Pressable
                      key={reason.id}
                      onPress={() => setSelectedReasonId(reason.id)}
                      style={({ pressed }) => [
                        styles.reasonChip,
                        WEB_EASE_TRANSITION,
                        Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                        active
                          ? getOutlinedBrandStyle(theme)
                          : {
                              backgroundColor: theme.surfaceSubtle,
                              borderWidth: 1.25,
                              borderColor: 'transparent',
                            },
                        { opacity: pressed ? 0.78 : 1 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.reasonChipText,
                          { color: active ? theme.brand : theme.textSecondary },
                        ]}
                      >
                        {reason.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View
                style={[
                  styles.replyBox,
                  { backgroundColor: theme.surfaceSubtle },
                ]}
              >
                <Text style={[styles.replyText, { color: theme.textPrimary }]}>
                  {activeReason.reply(habit.name, userName)}
                </Text>
              </View>

              <View style={styles.actionsCol}>
                <Pressable
                  onPress={() => {
                    toggleSkipHabit(habit.id);
                    onClose(true);
                  }}
                  style={({ pressed }) => [
                    WEB_EASE_TRANSITION,
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    { opacity: pressed ? 0.88 : 1 },
                  ]}
                >
                  <LinearGradient
                    colors={['#E45735', '#F97316']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.primaryBtn}
                  >
                    <Moon size={16} color="#FFFFFF" strokeWidth={2.2} />
                    <Text style={styles.primaryBtnText}>{dict.restConfirmBtn}</Text>
                  </LinearGradient>
                </Pressable>

                <Pressable
                  onPress={() => onClose(false)}
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    WEB_EASE_TRANSITION,
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    getOutlinedBrandStyle(theme),
                    { opacity: pressed ? 0.76 : 1 },
                  ]}
                >
                  <Text style={[styles.secondaryBtnText, { color: theme.brand }]}>
                    {dict.restPushThroughBtn}
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.44)',
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    borderTopLeftRadius: RADII.sheet,
    borderTopRightRadius: RADII.sheet,
    padding: 16,
    paddingBottom: 24,
    gap: 12,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  habitChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitName: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    flexShrink: 1,
  },
  streakBadge: {
    gap: 4,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    lineHeight: 24,
  },
  body: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  reasonWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  reasonChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.pill,
  },
  reasonChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
  },
  replyBox: {
    borderRadius: RADII.input,
    padding: 12,
  },
  replyText: {
    fontFamily: FONTS.medium,
    fontSize: 13.5,
    lineHeight: 20,
  },
  actionsCol: {
    gap: 8,
    marginTop: 4,
  },
  primaryBtn: {
    height: 46,
    borderRadius: RADII.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  secondaryBtn: {
    height: 44,
    borderRadius: RADII.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  destructiveGhostBtn: {
    height: 40,
    borderRadius: RADII.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  destructiveText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
});

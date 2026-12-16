import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Bell, Clock, Pencil, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import { FONTS, getPastel, PASTELS, RADII } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { GoalType, HabitIconName, PastelId, TimeOfDay } from '../types/habit';
import { generateEvenSlots } from '../utils/schedule';
import { HABIT_ICON_LIST, HabitIcon } from './HabitIcon';
import { SegmentedControl } from './SegmentedControl';

interface HabitEditorModalProps {
  visible: boolean;
  editHabitId: string | null;
  onClose: () => void;
}

const DAY_ORDER = [
  { idx: 1, label: 'M' },
  { idx: 2, label: 'T' },
  { idx: 3, label: 'W' },
  { idx: 4, label: 'T' },
  { idx: 5, label: 'F' },
  { idx: 6, label: 'S' },
  { idx: 0, label: 'S' },
];

export const HabitEditorModal: React.FC<HabitEditorModalProps> = ({
  visible,
  editHabitId,
  onClose,
}) => {
  const { state, theme, upsertHabit } = useKora();
  const lang = state.settings.language;
  const dict = getDict(lang);

  const [name, setName] = useState('');
  const [icon, setIcon] = useState<HabitIconName>('sparkles');
  const [color, setColor] = useState<PastelId>('teal');
  const [type, setType] = useState<GoalType>('checkin');
  const [target, setTarget] = useState('4');
  const [unit, setUnit] = useState('glasses');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('Anytime');
  const [time, setTime] = useState('08:00');
  const [duration, setDuration] = useState('15');
  const [note, setNote] = useState('');
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [pickerOpen, setPickerOpen] = useState(false);

  // All-day split schedule & timed reminders
  const [distributeEvenly, setDistributeEvenly] = useState(false);
  const [windowStart, setWindowStart] = useState('08:00');
  const [windowEnd, setWindowEnd] = useState('20:30');
  const [splitCount, setSplitCount] = useState('3');
  const [reminderEnabled, setReminderEnabled] = useState(true);

  useEffect(() => {
    if (!visible) return;
    setPickerOpen(false);
    if (editHabitId) {
      const h = state.habits.find((x) => x.id === editHabitId);
      if (h) {
        setName(h.name);
        setIcon(h.icon);
        setColor(h.color);
        setType(h.type);
        setTarget(String(h.target));
        setUnit(h.unit);
        setTimeOfDay(h.timeOfDay);
        setTime(h.time || '08:00');
        setDuration(String(h.duration || 15));
        setNote(h.note || '');
        setDays([...h.days]);
        setDistributeEvenly(
          Boolean(h.distributeEvenly || (h.reminderSlots && h.reminderSlots.length > 0))
        );
        setWindowStart(h.activeWindowStart || '08:00');
        setWindowEnd(h.activeWindowEnd || '20:30');
        setSplitCount(
          String(
            h.reminderSlots?.length ||
              (h.type === 'counter' ? Math.max(2, h.target) : 3)
          )
        );
        setReminderEnabled(h.reminderEnabled !== false);
        return;
      }
    }
    setName('');
    setIcon('sparkles');
    setColor('teal');
    setType('checkin');
    setTarget('4');
    setUnit(lang === 'vi' ? 'ly' : 'glasses');
    setTimeOfDay('Anytime');
    setTime('08:00');
    setDuration('15');
    setNote('');
    setDays([0, 1, 2, 3, 4, 5, 6]);
    setDistributeEvenly(false);
    setWindowStart('08:00');
    setWindowEnd('20:30');
    setSplitCount('3');
    setReminderEnabled(true);
  }, [visible, editHabitId, state.habits, lang]);

  const previewSlots = useMemo(() => {
    if (timeOfDay !== 'Anytime' || !distributeEvenly) return [];
    const desiredCount =
      type === 'counter'
        ? Math.max(2, Math.min(10, parseInt(target, 10) || 4))
        : Math.max(2, Math.min(8, parseInt(splitCount, 10) || 3));
    return generateEvenSlots(desiredCount, windowStart, windowEnd);
  }, [timeOfDay, distributeEvenly, type, target, splitCount, windowStart, windowEnd]);

  const toggleDay = (dayIdx: number) => {
    if (days.includes(dayIdx)) {
      if (days.length > 1) setDays(days.filter((d) => d !== dayIdx));
    } else {
      setDays([...days, dayIdx].sort());
    }
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const parsedTarget = type === 'counter' ? Math.max(1, parseInt(target, 10) || 1) : 1;
    const parsedUnit = type === 'counter' ? unit.trim() || 'times' : 'done';
    const parsedDuration = Math.max(1, parseInt(duration, 10) || 15);

    const isSplit = timeOfDay === 'Anytime' && distributeEvenly;

    upsertHabit({
      id: editHabitId ?? undefined,
      name: trimmed,
      icon,
      color,
      type,
      target: parsedTarget,
      unit: parsedUnit,
      timeOfDay,
      time: isSplit ? previewSlots[0] || windowStart : time.trim() || '08:00',
      duration: parsedDuration,
      note: note.trim(),
      days,
      distributeEvenly: isSplit,
      activeWindowStart: isSplit ? windowStart.trim() || '08:00' : undefined,
      activeWindowEnd: isSplit ? windowEnd.trim() || '20:30' : undefined,
      reminderSlots: isSplit ? previewSlots : undefined,
      reminderEnabled,
    });
    onClose();
  };

  const pastel = getPastel(color, theme.isDark);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: theme.card }]}>
          <View style={[styles.handle, { backgroundColor: theme.surfaceHover }]} />

          <View style={styles.topRow}>
            <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
              {editHabitId ? dict.editHabit : dict.newHabit}
            </Text>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.surfaceSubtle }]}
            >
              <X size={18} color={theme.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.formBody}>
            {/* Hero Large Icon + Floating Pencil Edit Badge + Borderless Title */}
            <View style={styles.heroBlock}>
              <Pressable
                onPress={() => setPickerOpen((prev) => !prev)}
                style={styles.heroPressable}
              >
                <View style={[styles.heroIcon, { backgroundColor: pastel.bg }]}>
                  <HabitIcon name={icon} size={34} color={pastel.fg} />
                </View>
                <View
                  style={[
                    styles.pencilBadge,
                    { backgroundColor: theme.card, borderColor: theme.bg },
                  ]}
                >
                  <Pencil size={13} color={theme.textPrimary} strokeWidth={2.3} />
                </View>
              </Pressable>

              {pickerOpen && (
                <View
                  style={[
                    styles.pickerDrawer,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}
                >
                  <View
                    style={[
                      styles.colorsRow,
                      { borderBottomColor: theme.surfaceHover },
                    ]}
                  >
                    {PASTELS.map((c) => {
                      const active = color === c.id;
                      return (
                        <Pressable
                          key={c.id}
                          onPress={() => setColor(c.id)}
                          style={[
                            styles.colorDot,
                            {
                              backgroundColor: c.fg,
                              transform: [{ scale: active ? 1.18 : 1 }],
                              borderWidth: active ? 2.5 : 0,
                              borderColor: theme.card,
                            },
                          ]}
                        />
                      );
                    })}
                  </View>

                  <View style={styles.iconsGrid}>
                    {HABIT_ICON_LIST.map((key) => {
                      const active = icon === key;
                      return (
                        <Pressable
                          key={key}
                          onPress={() => setIcon(key)}
                          style={[
                            styles.iconCell,
                            { backgroundColor: active ? pastel.bg : 'transparent' },
                          ]}
                        >
                          <HabitIcon
                            name={key}
                            size={19}
                            color={active ? pastel.fg : theme.textSecondary}
                          />
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}

              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={dict.habitNamePlaceholder}
                placeholderTextColor={theme.textSecondary}
                maxLength={40}
                style={[styles.heroTitleInput, { color: theme.textPrimary }]}
              />
            </View>

            {/* Goal Type */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {dict.lblGoalType.toUpperCase()}
              </Text>
              <SegmentedControl<GoalType>
                theme={theme}
                value={type}
                onChange={setType}
                options={[
                  { value: 'checkin', label: dict.simpleCheckin },
                  { value: 'counter', label: dict.counterTarget },
                ]}
              />
            </View>

            {type === 'counter' && (
              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                    {dict.lblTarget}
                  </Text>
                  <TextInput
                    value={target}
                    onChangeText={setTarget}
                    keyboardType="number-pad"
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.surfaceSubtle,
                        color: theme.textPrimary,
                      },
                    ]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                    {dict.lblUnit}
                  </Text>
                  <TextInput
                    value={unit}
                    onChangeText={setUnit}
                    maxLength={16}
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.surfaceSubtle,
                        color: theme.textPrimary,
                      },
                    ]}
                  />
                </View>
              </View>
            )}

            {/* Time of Day */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {dict.lblTimeOfDay.toUpperCase()}
              </Text>
              <SegmentedControl<TimeOfDay>
                theme={theme}
                value={timeOfDay}
                onChange={setTimeOfDay}
                options={[
                  { value: 'Anytime', label: dict.Anytime },
                  { value: 'Morning', label: dict.Morning },
                  { value: 'Afternoon', label: dict.Afternoon },
                  { value: 'Evening', label: dict.Evening },
                ]}
              />
            </View>

            {timeOfDay === 'Anytime' ? (
              <View
                style={[
                  styles.splitCard,
                  { backgroundColor: theme.surfaceSubtle },
                ]}
              >
                <View style={styles.splitToggleRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.splitTitle, { color: theme.textPrimary }]}>
                      {dict.lblDistributeEvenly}
                    </Text>
                    <Text style={[styles.splitSub, { color: theme.textSecondary }]}>
                      {dict.lblDistributeSub}
                    </Text>
                  </View>
                  <Switch
                    value={distributeEvenly}
                    onValueChange={setDistributeEvenly}
                    trackColor={{ false: theme.surfaceHover, true: theme.brand }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                {distributeEvenly && (
                  <>
                    <View style={styles.twoCol}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                          {dict.lblWindowStart}
                        </Text>
                        <TextInput
                          value={windowStart}
                          onChangeText={setWindowStart}
                          placeholder="08:00"
                          maxLength={5}
                          placeholderTextColor={theme.textSecondary}
                          style={[
                            styles.input,
                            {
                              backgroundColor: theme.card,
                              color: theme.textPrimary,
                            },
                          ]}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                          {dict.lblWindowEnd}
                        </Text>
                        <TextInput
                          value={windowEnd}
                          onChangeText={setWindowEnd}
                          placeholder="20:30"
                          maxLength={5}
                          placeholderTextColor={theme.textSecondary}
                          style={[
                            styles.input,
                            {
                              backgroundColor: theme.card,
                              color: theme.textPrimary,
                            },
                          ]}
                        />
                      </View>
                      {type === 'checkin' && (
                        <View style={{ width: 84 }}>
                          <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                            {dict.lblSlotCount}
                          </Text>
                          <TextInput
                            value={splitCount}
                            onChangeText={setSplitCount}
                            keyboardType="number-pad"
                            maxLength={2}
                            style={[
                              styles.input,
                              {
                                backgroundColor: theme.card,
                                color: theme.textPrimary,
                                textAlign: 'center',
                              },
                            ]}
                          />
                        </View>
                      )}
                    </View>

                    {previewSlots.length > 0 && (
                      <View style={styles.previewSlotsBlock}>
                        <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                          {dict.lblPreviewSlots} ({previewSlots.length})
                        </Text>
                        <View style={styles.previewChipsWrap}>
                          {previewSlots.map((slot) => (
                            <View
                              key={slot}
                              style={[
                                styles.previewChip,
                                { backgroundColor: theme.card },
                              ]}
                            >
                              <Clock size={11} color={theme.brand} strokeWidth={2.2} />
                              <Text
                                style={[
                                  styles.previewChipText,
                                  { color: theme.textPrimary },
                                ]}
                              >
                                {slot}
                              </Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    )}
                  </>
                )}
              </View>
            ) : (
              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {dict.lblTime.toUpperCase()}
                  </Text>
                  <TextInput
                    value={time}
                    onChangeText={setTime}
                    placeholder="08:00"
                    maxLength={5}
                    placeholderTextColor={theme.textSecondary}
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.surfaceSubtle,
                        color: theme.textPrimary,
                      },
                    ]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {dict.lblDuration.toUpperCase()}
                  </Text>
                  <TextInput
                    value={duration}
                    onChangeText={setDuration}
                    keyboardType="number-pad"
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.surfaceSubtle,
                        color: theme.textPrimary,
                      },
                    ]}
                  />
                </View>
              </View>
            )}

            {/* Per-habit Timed Reminder Toggle */}
            {(timeOfDay !== 'Anytime' || distributeEvenly) && (
              <View
                style={[
                  styles.reminderRow,
                  { backgroundColor: theme.surfaceSubtle },
                ]}
              >
                <View style={styles.reminderLeft}>
                  <Bell size={16} color={theme.brand} strokeWidth={2.2} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.splitTitle, { color: theme.textPrimary }]}>
                      {dict.lblHabitReminder}
                    </Text>
                    <Text style={[styles.splitSub, { color: theme.textSecondary }]}>
                      {dict.lblHabitReminderSub}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={reminderEnabled}
                  onValueChange={setReminderEnabled}
                  trackColor={{ false: theme.surfaceHover, true: theme.brand }}
                  thumbColor="#FFFFFF"
                />
              </View>
            )}

            {/* Frequency */}
            <View style={styles.field}>
              <View style={styles.freqHeader}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  {dict.lblFrequency.toUpperCase()}
                </Text>
                <Pressable onPress={() => setDays([0, 1, 2, 3, 4, 5, 6])}>
                  <Text style={[styles.freqLink, { color: theme.brand }]}>
                    {days.length === 7 ? dict.everyDay : dict.daysPerWk(days.length)}
                  </Text>
                </Pressable>
              </View>
              <View style={styles.daysRow}>
                {DAY_ORDER.map((d) => {
                  const active = days.includes(d.idx);
                  return (
                    <Pressable
                      key={d.idx}
                      onPress={() => toggleDay(d.idx)}
                      style={[
                        styles.dayPill,
                        {
                          backgroundColor: active
                            ? theme.brand
                            : theme.surfaceSubtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayPillText,
                          { color: active ? '#FFFFFF' : theme.textSecondary },
                        ]}
                      >
                        {d.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Note */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {dict.lblNote.toUpperCase()}
              </Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                maxLength={80}
                placeholder={dict.notePlaceholder}
                placeholderTextColor={theme.textSecondary}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    color: theme.textPrimary,
                  },
                ]}
              />
            </View>

            {/* Save Button */}
            <Pressable
              onPress={handleSave}
              disabled={!name.trim()}
              style={{ opacity: name.trim() ? 1 : 0.5, marginTop: 4 }}
            >
              <LinearGradient
                colors={['#0F766E', '#10B981']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.saveBtn}
              >
                <Text style={styles.saveText}>{dict.saveHabit}</Text>
              </LinearGradient>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 32,
    maxHeight: '92%',
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontFamily: FONTS.bold,
    fontSize: 20,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formBody: {
    gap: 16,
    paddingBottom: 12,
  },
  heroBlock: {
    alignItems: 'center',
    gap: 10,
  },
  heroPressable: {
    position: 'relative',
  },
  heroIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pencilBadge: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 3,
  },
  pickerDrawer: {
    width: '100%',
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  colorsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  iconsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'space-between',
  },
  iconCell: {
    width: '14.5%',
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitleInput: {
    width: '100%',
    textAlign: 'center',
    fontFamily: FONTS.bold,
    fontSize: 20,
    paddingVertical: 6,
  },
  field: {
    gap: 6,
  },
  label: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  subLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    marginBottom: 6,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 12,
  },
  input: {
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
  freqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  freqLink: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  daysRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dayPill: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPillText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  saveBtn: {
    borderRadius: RADII.input,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  splitCard: {
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  splitToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  splitTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
  splitSub: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    marginTop: 2,
  },
  previewSlotsBlock: {
    gap: 4,
  },
  previewChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  previewChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
  },
  previewChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  reminderRow: {
    borderRadius: 16,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  reminderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});

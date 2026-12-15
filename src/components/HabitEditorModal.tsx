import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Pencil, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import { FONTS, getPastel, PASTELS, RADII } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { GoalType, HabitIconName, PastelId, TimeOfDay } from '../types/habit';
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
        return;
      }
    }
    setName('');
    setIcon('sparkles');
    setColor('teal');
    setType('checkin');
    setTarget('4');
    setUnit('glasses');
    setTimeOfDay('Anytime');
    setTime('08:00');
    setDuration('15');
    setNote('');
    setDays([0, 1, 2, 3, 4, 5, 6]);
  }, [visible, editHabitId, state.habits]);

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

    upsertHabit({
      id: editHabitId ?? undefined,
      name: trimmed,
      icon,
      color,
      type,
      target: parsedTarget,
      unit: parsedUnit,
      timeOfDay,
      time: time.trim() || '08:00',
      duration: parsedDuration,
      note: note.trim(),
      days,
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

            {timeOfDay !== 'Anytime' && (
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
});

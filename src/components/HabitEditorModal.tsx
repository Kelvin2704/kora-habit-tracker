import React, { useEffect, useMemo, useState } from 'react';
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
import { Bell, Clock, Pencil, Smile, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import {
  FONTS,
  getBlurBackdropStyle,
  getOutlinedBrandStyle,
  getPastel,
  isCustomHexColor,
  normalizeHexColor,
  PASTELS,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict, getTimeOfDayLabel } from '../i18n/translations';
import {
  CommunityBlueprint,
  FocusGoal,
  GoalType,
  HabitIconName,
  HabitVisibility,
  PastelId,
  TimeOfDay,
} from '../types/habit';
import { getWeekdayLabels } from '../utils/dates';
import {
  generateEvenSlots,
  isTimeInPeriod,
  normalizeHHMM,
  PERIOD_TIME_RANGES,
} from '../utils/schedule';
import {
  HABIT_EMOJI_SUGGESTIONS,
  HABIT_ICON_LIST,
  HabitIcon,
  isPresetHabitIcon,
} from './HabitIcon';
import { KoraSwitch } from './KoraSwitch';
import { SegmentedControl } from './SegmentedControl';

interface HabitEditorModalProps {
  visible: boolean;
  editHabitId: string | null;
  initialBlueprint?: CommunityBlueprint | null;
  onClose: () => void;
}

const DAY_INDEXES = [1, 2, 3, 4, 5, 6, 0] as const;

const TIME_PRESETS = {
  Morning: { defaultTime: '08:00', options: ['07:00', '08:00', '09:30'] },
  Afternoon: { defaultTime: '15:00', options: ['13:00', '15:00', '17:00'] },
  Evening: { defaultTime: '20:00', options: ['18:30', '20:00', '21:30'] },
} as const;

type IconPickerTab = 'icons' | 'emoji';

function extractLatestEmoji(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const SegmenterCtor = (
    Intl as {
      Segmenter?: new (
        loc?: string,
        opts?: { granularity: string }
      ) => { segment: (s: string) => Iterable<{ segment: string }> };
    }
  ).Segmenter;
  if (SegmenterCtor) {
    const segs = Array.from(
      new SegmenterCtor(undefined, { granularity: 'grapheme' }).segment(trimmed)
    );
    const last = segs[segs.length - 1]?.segment;
    if (last && !/^[\x00-\x7F]+$/.test(last)) return last;
  }
  const chars = Array.from(trimmed);
  const lastChar = chars[chars.length - 1];
  return lastChar && !/^[\x00-\x7F]+$/.test(lastChar) ? lastChar : null;
}

export const HabitEditorModal: React.FC<HabitEditorModalProps> = ({
  visible,
  editHabitId,
  initialBlueprint,
  onClose,
}) => {
  const { state, theme, upsertHabit } = useKora();
  const lang = state.settings.language;
  const dict = getDict(lang);
  const weekdayLabels = getWeekdayLabels(lang);

  const [name, setName] = useState('');
  const [icon, setIcon] = useState<HabitIconName>('sparkles');
  const [color, setColor] = useState<PastelId>('teal');
  const [type, setType] = useState<GoalType>('checkin');
  const [target, setTarget] = useState('4');
  const [unit, setUnit] = useState('glasses');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('Anytime');
  const [draftTimes, setDraftTimes] = useState<Partial<Record<TimeOfDay, string>>>({});
  const [focusedTimeControl, setFocusedTimeControl] = useState<string | null>(null);
  const [duration, setDuration] = useState('15');
  const [note, setNote] = useState('');
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<IconPickerTab>('icons');
  const [customHexDraft, setCustomHexDraft] = useState('#0F766E');
  const [emojiInputDraft, setEmojiInputDraft] = useState('');

  // All-day split schedule & timed reminders
  const [distributeEvenly, setDistributeEvenly] = useState(false);
  const [windowStart, setWindowStart] = useState('08:00');
  const [windowEnd, setWindowEnd] = useState('20:30');
  const [splitCount, setSplitCount] = useState('3');
  const [counterSlotCount, setCounterSlotCount] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [visibility, setVisibility] = useState<HabitVisibility>('private');
  const [benefit, setBenefit] = useState('');
  const [liteLabel, setLiteLabel] = useState('');
  const [stackAfterHabitId, setStackAfterHabitId] = useState<string | undefined>(
    undefined
  );
  const [categoryDraft, setCategoryDraft] = useState<FocusGoal | undefined>(
    undefined
  );
  const [sourceBlueprintId, setSourceBlueprintId] = useState<string | undefined>(
    undefined
  );

  useEffect(() => {
    if (!visible) return;
    setPickerOpen(false);
    setFocusedTimeControl(null);
    if (editHabitId) {
      const h = state.habits.find((x) => x.id === editHabitId);
      if (h) {
        setName(h.name);
        setIcon(h.icon);
        setColor(h.color);
        setPickerTab(isPresetHabitIcon(h.icon) ? 'icons' : 'emoji');
        setEmojiInputDraft(isPresetHabitIcon(h.icon) ? '' : h.icon);
        const presetSwatch = PASTELS.find((p) => p.id === h.color);
        setCustomHexDraft(
          normalizeHexColor(h.color) ?? presetSwatch?.fg ?? '#0F766E'
        );
        setType(h.type);
        setTarget(String(h.target));
        setUnit(h.unit);
        setTimeOfDay(h.timeOfDay);
        setDraftTimes(h.time ? { [h.timeOfDay]: h.time } : {});
        setDuration(String(h.duration || 15));
        setNote(h.note || '');
        setDays([...h.days]);
        setDistributeEvenly(
          Boolean(h.distributeEvenly || (h.reminderSlots && h.reminderSlots.length > 0))
        );
        setWindowStart(h.activeWindowStart || '08:00');
        setWindowEnd(h.activeWindowEnd || '20:30');
        setSplitCount(String(h.type === 'checkin' ? h.reminderSlots?.length || 3 : 3));
        const counterCount = h.type === 'counter' ? h.reminderSlots?.length : undefined;
        setCounterSlotCount(counterCount && counterCount !== Math.min(10, h.target) ? String(counterCount) : '');
        setReminderEnabled(h.reminderEnabled !== false);
        setVisibility(h.visibility ?? 'private');
        setBenefit(h.benefit || '');
        setLiteLabel(h.liteLabel || '');
        setStackAfterHabitId(h.stackAfterHabitId);
        setCategoryDraft(h.category);
        setSourceBlueprintId(h.sourceBlueprintId);
        return;
      }
    }
    if (!editHabitId && initialBlueprint) {
      const bp = initialBlueprint;
      setName(bp.name);
      setIcon(bp.icon);
      setColor(bp.color);
      setPickerTab(isPresetHabitIcon(bp.icon) ? 'icons' : 'emoji');
      setEmojiInputDraft(isPresetHabitIcon(bp.icon) ? '' : bp.icon);
      const presetSwatch = PASTELS.find((p) => p.id === bp.color);
      setCustomHexDraft(
        normalizeHexColor(bp.color) ?? presetSwatch?.fg ?? '#0F766E'
      );
      setType(bp.type);
      setTarget(String(bp.target || 1));
      setUnit(bp.unit || (lang === 'vi' ? 'lần' : 'times'));
      setTimeOfDay(bp.timeOfDay);
      setDraftTimes(bp.time ? { [bp.timeOfDay]: bp.time } : {});
      setDuration(String(bp.duration || 15));
      setNote(bp.note || '');
      setDays(bp.days.length > 0 ? [...bp.days] : [0, 1, 2, 3, 4, 5, 6]);
      setDistributeEvenly(
        Boolean(bp.distributeEvenly || (bp.reminderSlots && bp.reminderSlots.length > 0))
      );
      setWindowStart(bp.activeWindowStart || '08:00');
      setWindowEnd(bp.activeWindowEnd || '20:30');
      setSplitCount(String(bp.type === 'checkin' ? bp.reminderSlots?.length || 3 : 3));
      const counterCount = bp.type === 'counter' ? bp.reminderSlots?.length : undefined;
      setCounterSlotCount(counterCount && counterCount !== Math.min(10, bp.target) ? String(counterCount) : '');
      setReminderEnabled(true);
      setVisibility('private');
      setBenefit('');
      setLiteLabel('');
      setStackAfterHabitId(undefined);
      setCategoryDraft(bp.category);
      setSourceBlueprintId(bp.id);
      return;
    }
    setName('');
    setIcon('sparkles');
    setColor('teal');
    setPickerTab('icons');
    setCustomHexDraft('#0F766E');
    setEmojiInputDraft('');
    setType('checkin');
    setTarget('4');
    setUnit(lang === 'vi' ? 'ly' : 'glasses');
    setTimeOfDay('Anytime');
    setDraftTimes({});
    setDuration('15');
    setNote('');
    setDays([0, 1, 2, 3, 4, 5, 6]);
    setDistributeEvenly(false);
    setWindowStart('08:00');
    setWindowEnd('20:30');
    setSplitCount('3');
    setCounterSlotCount('');
    setReminderEnabled(true);
    setVisibility('private');
    setBenefit('');
    setLiteLabel('');
    setStackAfterHabitId(undefined);
    setCategoryDraft(undefined);
    setSourceBlueprintId(undefined);
  }, [visible, editHabitId, initialBlueprint, state.habits, lang]);

  const presets = timeOfDay === 'Anytime' ? null : TIME_PRESETS[timeOfDay];
  const defaultTime = presets?.defaultTime ?? '08:00';
  const time = draftTimes[timeOfDay] ?? defaultTime;
  const updateDraftTime = (value: string) =>
    setDraftTimes((current) => ({ ...current, [timeOfDay]: value }));

  const periodRange = timeOfDay === 'Anytime' ? null : PERIOD_TIME_RANGES[timeOfDay];
  const normalizedInputTime = normalizeHHMM(time);
  const timeError = useMemo(() => {
    if (timeOfDay === 'Anytime' || !periodRange) return null;
    if (!normalizedInputTime) return dict.invalidTimeFormat;
    if (!isTimeInPeriod(normalizedInputTime, timeOfDay)) {
      return dict.timeOutOfPeriod(
        getTimeOfDayLabel(lang, timeOfDay),
        periodRange.start,
        periodRange.end
      );
    }
    return null;
  }, [timeOfDay, periodRange, normalizedInputTime, dict, lang]);

  const counterMaxSlots = Math.max(1, Math.min(10, parseInt(target, 10) || 1));
  const previewSlots = useMemo(() => {
    if (timeOfDay !== 'Anytime' || !distributeEvenly) return [];
    const desiredCount =
      type === 'counter'
        ? Math.max(1, Math.min(counterMaxSlots, parseInt(counterSlotCount, 10) || counterMaxSlots))
        : Math.max(2, Math.min(8, parseInt(splitCount, 10) || 3));
    return generateEvenSlots(desiredCount, windowStart, windowEnd);
  }, [timeOfDay, distributeEvenly, type, counterMaxSlots, counterSlotCount, splitCount, windowStart, windowEnd]);

  const toggleDay = (dayIdx: number) => {
    if (days.includes(dayIdx)) {
      if (days.length > 1) setDays(days.filter((d) => d !== dayIdx));
    } else {
      setDays([...days, dayIdx].sort());
    }
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed || timeError) return;
    const parsedTarget = type === 'counter' ? Math.max(1, parseInt(target, 10) || 1) : 1;
    const parsedUnit = type === 'counter' ? unit.trim() || 'times' : 'done';
    const parsedDuration = Math.max(1, parseInt(duration, 10) || 15);

    const isSplit = timeOfDay === 'Anytime' && distributeEvenly;
    const resolvedTime = isSplit
      ? previewSlots[0] || windowStart
      : normalizedInputTime || defaultTime;

    upsertHabit({
      id: editHabitId ?? undefined,
      name: trimmed,
      icon,
      color,
      type,
      target: parsedTarget,
      unit: parsedUnit,
      timeOfDay,
      time: resolvedTime,
      duration: parsedDuration,
      note: note.trim(),
      days,
      distributeEvenly: isSplit,
      activeWindowStart: isSplit ? windowStart.trim() || '08:00' : undefined,
      activeWindowEnd: isSplit ? windowEnd.trim() || '20:30' : undefined,
      reminderSlots: isSplit ? previewSlots : undefined,
      reminderEnabled,
      visibility,
      benefit: benefit.trim() || undefined,
      liteLabel: liteLabel.trim() || undefined,
      stackAfterHabitId,
      category: categoryDraft,
      sourceBlueprintId,
    });
    onClose();
  };

  const pastel = getPastel(color, theme.isDark);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.backdrop, getBlurBackdropStyle(theme.isDark)]}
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
            {!editHabitId && initialBlueprint && (
              <View
                style={[
                  styles.cloneBanner,
                  { backgroundColor: theme.brandLight },
                ]}
              >
                <Text style={[styles.cloneBannerText, { color: theme.brand }]}>
                  {dict.discoverCloneHint}
                </Text>
              </View>
            )}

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
                  {/* Top row: Icon / Emoji switcher + Close X */}
                  <View style={styles.pickerTopBar}>
                    <View style={{ flex: 1 }}>
                      <SegmentedControl<IconPickerTab>
                        theme={theme}
                        value={pickerTab}
                        onChange={setPickerTab}
                        options={[
                          { value: 'icons', label: dict.pickerTabIcons },
                          { value: 'emoji', label: dict.pickerTabEmoji },
                        ]}
                      />
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={dict.pickerCloseBtn}
                      onPress={() => setPickerOpen(false)}
                      style={({ pressed }) => [
                        styles.pickerCloseIconBtn,
                        WEB_EASE_TRANSITION,
                        Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                        {
                          backgroundColor: theme.card,
                          opacity: pressed ? 0.72 : 1,
                        },
                      ]}
                    >
                      <X size={15} color={theme.textSecondary} strokeWidth={2.3} />
                    </Pressable>
                  </View>

                  {/* Single compact Color Row: 6 presets + Color Picker + Hex */}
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
                          onPress={() => {
                            setColor(c.id);
                            setCustomHexDraft(c.fg);
                          }}
                          style={({ pressed }) => [
                            styles.colorDot,
                            WEB_EASE_TRANSITION,
                            Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                            {
                              backgroundColor: c.fg,
                              transform: [{ scale: active ? 1.14 : 1 }],
                              borderWidth: active ? 2 : 0,
                              borderColor: theme.card,
                              opacity: pressed ? 0.8 : 1,
                            },
                          ]}
                        />
                      );
                    })}

                    {/* Browser Color Picker swatch (7-color rainbow gradient) */}
                    <View style={styles.customSwatchWrap}>
                      <View
                        style={[
                          styles.colorDot,
                          styles.customColorTrigger,
                          {
                            transform: [{ scale: isCustomHexColor(color) ? 1.14 : 1 }],
                            borderWidth: isCustomHexColor(color) ? 2 : 0,
                            borderColor: theme.card,
                          },
                        ]}
                      >
                        {Platform.OS === 'web' ? (
                          <View
                            style={[
                              StyleSheet.absoluteFill,
                              {
                                backgroundImage:
                                  'conic-gradient(#EF4444, #F97316, #EAB308, #22C55E, #06B6D4, #3B82F6, #A855F7, #EF4444)',
                              } as object,
                            ]}
                          />
                        ) : (
                          <LinearGradient
                            colors={[
                              '#EF4444',
                              '#F97316',
                              '#EAB308',
                              '#22C55E',
                              '#06B6D4',
                              '#3B82F6',
                              '#A855F7',
                            ]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                          />
                        )}
                        {Platform.OS === 'web' &&
                          React.createElement('input', {
                            type: 'color',
                            'aria-label': dict.pickerCustomColor,
                            value: normalizeHexColor(customHexDraft) ?? '#0F766E',
                            onChange: (e: { target: { value: string } }) => {
                              const nextHex = normalizeHexColor(e.target.value);
                              if (nextHex) {
                                setCustomHexDraft(nextHex);
                                setColor(nextHex);
                              }
                            },
                            style: {
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              opacity: 0,
                              cursor: 'pointer',
                              border: 'none',
                              padding: 0,
                            },
                          })}
                      </View>
                    </View>

                    {/* Compact inline Hex input */}
                    <View
                      style={[
                        styles.hexInputBox,
                        {
                          backgroundColor: theme.card,
                          borderColor: isCustomHexColor(color)
                            ? theme.brand
                            : 'transparent',
                        },
                      ]}
                    >
                      <TextInput
                        value={customHexDraft}
                        onChangeText={(txt) => {
                          setCustomHexDraft(txt);
                          const valid = normalizeHexColor(txt);
                          if (valid) setColor(valid);
                        }}
                        placeholder="#0F766E"
                        placeholderTextColor={theme.textSecondary}
                        autoCapitalize="characters"
                        maxLength={7}
                        style={[styles.hexInput, { color: theme.textPrimary }]}
                      />
                    </View>
                  </View>

                  {pickerTab === 'icons' ? (
                    <View style={styles.iconsGrid}>
                      {HABIT_ICON_LIST.map((key) => {
                        const active = icon === key;
                        return (
                          <Pressable
                            key={key}
                            onPress={() => setIcon(key)}
                            style={({ pressed }) => [
                              styles.iconCell,
                              WEB_EASE_TRANSITION,
                              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                              {
                                backgroundColor: active ? pastel.bgStrong : 'transparent',
                                opacity: pressed ? 0.78 : 1,
                              },
                            ]}
                          >
                            <HabitIcon
                              name={key}
                              size={18}
                              color={active ? pastel.fg : theme.textSecondary}
                            />
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : (
                    <View style={styles.emojiSection}>
                      <View
                        style={[
                          styles.emojiInputWrap,
                          { backgroundColor: theme.card },
                        ]}
                      >
                        <Smile size={15} color={theme.brand} strokeWidth={2.2} />
                        <TextInput
                          value={emojiInputDraft}
                          onChangeText={(txt) => {
                            setEmojiInputDraft(txt);
                            const emoji = extractLatestEmoji(txt);
                            if (emoji) {
                              setIcon(emoji);
                              setEmojiInputDraft(emoji);
                            }
                          }}
                          placeholder={dict.pickerEmojiPlaceholder}
                          placeholderTextColor={theme.textSecondary}
                          accessibilityLabel={dict.pickerEmojiLabel}
                          style={[styles.emojiInput, { color: theme.textPrimary }]}
                        />
                      </View>

                      <View style={styles.iconsGrid}>
                        {HABIT_EMOJI_SUGGESTIONS.slice(0, 12).map((em) => {
                          const active = icon === em;
                          return (
                            <Pressable
                              key={em}
                              onPress={() => {
                                setIcon(em);
                                setEmojiInputDraft(em);
                              }}
                              style={({ pressed }) => [
                                styles.iconCell,
                                WEB_EASE_TRANSITION,
                                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                                active
                                  ? getOutlinedBrandStyle(theme)
                                  : {
                                      backgroundColor: theme.card,
                                      borderWidth: 1.25,
                                      borderColor: 'transparent',
                                    },
                                { opacity: pressed ? 0.78 : 1 },
                              ]}
                            >
                              <Text style={styles.emojiCellText}>{em}</Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  )}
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
                <View style={[styles.field, styles.fieldColumn]}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {dict.lblTarget.toUpperCase()}
                  </Text>
                  <TextInput
                    accessibilityLabel={dict.lblTarget}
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
                <View style={[styles.field, styles.fieldColumn]}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {dict.lblUnit.toUpperCase()}
                  </Text>
                  <TextInput
                    accessibilityLabel={dict.lblUnit}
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

            {!presets ? (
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
                  <KoraSwitch
                    theme={theme}
                    value={distributeEvenly}
                    onValueChange={setDistributeEvenly}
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
                        <View style={{ width: 88 }}>
                          <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                            {dict.lblSlotCount}
                          </Text>
                          <TextInput
                            accessibilityLabel={dict.lblSlotCount}
                            value={type === 'counter' ? counterSlotCount : splitCount}
                            onChangeText={type === 'counter' ? setCounterSlotCount : setSplitCount}
                            placeholder={String(counterMaxSlots)}
                            placeholderTextColor={theme.textSecondary}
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
                    </View>

                    {previewSlots.length > 0 && (
                      <View style={styles.previewSlotsBlock}>
                        <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                          {dict.lblPreviewSlots} ({previewSlots.length})
                        </Text>
                        <View style={styles.previewChipsWrap}>
                          {previewSlots.map((slot, index) => (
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
                                {type === 'counter' && ` · ${
                                  Math.floor(Math.max(1, parseInt(target, 10) || 1) / previewSlots.length) +
                                  (index < Math.max(1, parseInt(target, 10) || 1) % previewSlots.length ? 1 : 0)
                                } ${unit.trim() || '×'}`}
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
              <View style={styles.timedFields}>
                <View style={styles.twoCol}>
                  <View style={[styles.field, styles.fieldColumn]}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      {dict.lblTime.toUpperCase()}
                    </Text>
                    <TextInput
                      accessibilityLabel={dict.lblTime}
                      value={time}
                      onChangeText={updateDraftTime}
                      onFocus={() => setFocusedTimeControl('input')}
                      onBlur={() => {
                        setFocusedTimeControl(null);
                        if (normalizedInputTime && normalizedInputTime !== time) {
                          updateDraftTime(normalizedInputTime);
                        }
                      }}
                      placeholder={defaultTime}
                      maxLength={5}
                      placeholderTextColor={theme.textSecondary}
                      style={[
                        styles.input,
                        styles.timeControl,
                        {
                          backgroundColor: theme.surfaceSubtle,
                          color: theme.textPrimary,
                          borderColor: timeError
                            ? theme.danger
                            : focusedTimeControl === 'input'
                            ? theme.brand
                            : 'transparent',
                        },
                      ]}
                    />
                  </View>
                  <View style={[styles.field, styles.fieldColumn]}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      {dict.lblDuration.toUpperCase()}
                    </Text>
                    <TextInput
                      accessibilityLabel={dict.lblDuration}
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
                {timeError && (
                  <Text style={[styles.timeErrorText, { color: theme.danger }]}>
                    {timeError}
                  </Text>
                )}
                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {dict.suggestedHabitTimes.toUpperCase()}
                    {periodRange ? ` (${periodRange.start} – ${periodRange.end})` : ''}
                  </Text>
                  <View style={styles.previewChipsWrap}>
                    {presets.options.map((option) => {
                      const selected = (normalizedInputTime ?? time.trim()) === option;
                      return (
                        <Pressable
                          key={option}
                          accessibilityRole="button"
                          aria-pressed={selected}
                          accessibilityLabel={`${dict.lblTime}: ${option}`}
                          onFocus={() => setFocusedTimeControl(option)}
                          onBlur={() => setFocusedTimeControl(null)}
                          onPress={() => updateDraftTime(option)}
                          style={({ pressed }) => [
                            styles.previewChip,
                            styles.timePreset,
                            {
                              backgroundColor: selected
                                ? theme.isDark
                                  ? theme.card
                                  : '#FFFFFF'
                                : pressed
                                ? theme.surfaceHover
                                : theme.surfaceSubtle,
                              borderColor: selected || focusedTimeControl === option ? theme.brand : 'transparent',
                            },
                          ]}
                        >
                          <Text style={[styles.timePresetText, { color: selected ? theme.brand : theme.textPrimary }]}>
                            {option}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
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
                <KoraSwitch
                  theme={theme}
                  value={reminderEnabled}
                  onValueChange={setReminderEnabled}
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
                {DAY_INDEXES.map((dayIdx, pos) => {
                  const active = days.includes(dayIdx);
                  const label =
                    lang === 'vi'
                      ? weekdayLabels[pos]
                      : weekdayLabels[pos].charAt(0) + weekdayLabels[pos].slice(1).toLowerCase();
                  return (
                    <Pressable
                      key={dayIdx}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => toggleDay(dayIdx)}
                      style={({ pressed }) => [
                        styles.dayPill,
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
                        numberOfLines={1}
                        style={[
                          styles.dayPillText,
                          lang !== 'vi' && styles.dayPillTextEn,
                          { color: active ? theme.brand : theme.textSecondary },
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Note */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {(visibility === 'community'
                  ? dict.lblNoteCommunity
                  : dict.lblNote
                ).toUpperCase()}
              </Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                maxLength={120}
                placeholder={
                  visibility === 'community'
                    ? dict.noteCommunityPlaceholder
                    : dict.notePlaceholder
                }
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

            {/* Optional Benefit (Real Impact), 2-Minute Lite Label & Habit Stack Anchor */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {dict.benefitLabel.toUpperCase()}
              </Text>
              <TextInput
                value={benefit}
                onChangeText={setBenefit}
                maxLength={100}
                placeholder={dict.benefitPlaceholder}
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

            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {dict.liteLabelField.toUpperCase()}
              </Text>
              <TextInput
                value={liteLabel}
                onChangeText={setLiteLabel}
                maxLength={90}
                placeholder={dict.liteLabelPlaceholder}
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

            {state.habits.filter((h) => !h.archived && h.id !== editHabitId).length > 0 && (
              <View style={styles.field}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  {dict.stackAfterLabel.toUpperCase()}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  <Pressable
                    onPress={() => setStackAfterHabitId(undefined)}
                    style={({ pressed }) => [
                      styles.dayPill,
                      {
                        backgroundColor: !stackAfterHabitId
                          ? theme.card
                          : theme.surfaceSubtle,
                        borderColor: !stackAfterHabitId
                          ? theme.brand
                          : 'transparent',
                        borderWidth: 1.5,
                        paddingHorizontal: 10,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayPillText,
                        {
                          color: !stackAfterHabitId
                            ? theme.brand
                            : theme.textSecondary,
                        },
                      ]}
                    >
                      {dict.stackAfterNone}
                    </Text>
                  </Pressable>
                  {state.habits
                    .filter((h) => !h.archived && h.id !== editHabitId)
                    .map((anchor) => {
                      const active = stackAfterHabitId === anchor.id;
                      return (
                        <Pressable
                          key={anchor.id}
                          onPress={() => setStackAfterHabitId(anchor.id)}
                          style={({ pressed }) => [
                            styles.dayPill,
                            {
                              backgroundColor: active
                                ? theme.card
                                : theme.surfaceSubtle,
                              borderColor: active ? theme.brand : 'transparent',
                              borderWidth: 1.5,
                              paddingHorizontal: 10,
                              opacity: pressed ? 0.78 : 1,
                            },
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.dayPillText,
                              { color: active ? theme.brand : theme.textSecondary },
                            ]}
                          >
                            {anchor.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                </ScrollView>
              </View>
            )}

            {/* Opt-in Community Visibility */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {dict.lblVisibility.toUpperCase()}
              </Text>
              <SegmentedControl<HabitVisibility>
                theme={theme}
                value={visibility}
                onChange={setVisibility}
                options={[
                  { value: 'private', label: dict.visibilityPrivate },
                  { value: 'community', label: dict.visibilityCommunity },
                ]}
              />
              <Text style={[styles.splitSub, { color: theme.textSecondary }]}>
                {visibility === 'community'
                  ? dict.visibilityCommunitySub
                  : dict.visibilityPrivateSub}
              </Text>
            </View>
          </ScrollView>

          {/* Sticky Footer Action */}
          <View style={[styles.stickyFooter, { borderTopColor: theme.lineMuted }]}>
            <Pressable
              onPress={handleSave}
              disabled={!name.trim() || Boolean(timeError)}
              style={{ opacity: name.trim() && !timeError ? 1 : 0.5 }}
            >
              <LinearGradient
                colors={theme.brandGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.saveBtn}
              >
                <Text style={styles.saveText}>{dict.saveHabit}</Text>
              </LinearGradient>
            </Pressable>
          </View>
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
    borderTopLeftRadius: RADII.sheet,
    borderTopRightRadius: RADII.sheet,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 0,
    maxHeight: '92%',
    flexShrink: 1,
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
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formBody: {
    gap: 16,
    paddingBottom: 12,
  },
  cloneBanner: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cloneBannerText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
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
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  pickerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pickerCloseIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  customSwatchWrap: {
    position: 'relative',
  },
  customColorTrigger: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hexInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    height: 28,
    borderRadius: 9,
    borderWidth: 1.25,
  },
  hexInput: {
    width: 64,
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
    paddingVertical: 0,
    textAlign: 'center',
  },
  iconsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'space-between',
  },
  iconCell: {
    width: '15%',
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiSection: {
    gap: 8,
  },
  emojiInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 36,
  },
  emojiInput: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 13,
    paddingVertical: 0,
  },
  emojiCellText: {
    fontSize: 18,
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
  timedFields: {
    gap: 10,
  },
  timeErrorText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    marginTop: -2,
  },
  fieldColumn: {
    flex: 1,
    minWidth: 0,
  },
  input: {
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
  timeControl: {
    borderWidth: 2,
    minHeight: 44,
    paddingVertical: 9,
    fontVariant: ['tabular-nums'],
  },
  timePreset: {
    minHeight: 44,
    minWidth: 64,
    justifyContent: 'center',
    borderWidth: 2,
  },
  timePresetText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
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
    fontSize: 12.5,
  },
  dayPillTextEn: {
    fontSize: 11,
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
  stickyFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingBottom: 20,
    marginTop: 4,
  },
});

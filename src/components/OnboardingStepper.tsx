import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Compass,
  Heart,
  Sparkles,
  Zap,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import { FONTS, getPastel, RADII } from '../theme/tokens';
import { getDict, getFocusGoalLabel, getTimeOfDayLabel } from '../i18n/translations';
import { FocusGoal, Language } from '../types/habit';
import { HABIT_TEMPLATES } from '../data/templates';
import { KoraLogo } from './KoraLogo';
import { HabitIcon } from './HabitIcon';
import { SegmentedControl } from './SegmentedControl';

const TOTAL_STEPS = 4;

const GOAL_CARDS: {
  id: FocusGoal;
  icon: 'heart' | 'zap' | 'sparkles' | 'compass';
}[] = [
  { id: 'health', icon: 'heart' },
  { id: 'focus', icon: 'zap' },
  { id: 'mindfulness', icon: 'sparkles' },
  { id: 'balance', icon: 'compass' },
];

const REMINDER_PRESETS = [
  { time: '06:30', labelKey: 'onbMorningSlot' as const },
  { time: '08:00', labelKey: 'onbStandardSlot' as const },
  { time: '12:30', labelKey: 'onbMiddaySlot' as const },
  { time: '20:30', labelKey: 'onbEveningSlot' as const },
];

export const OnboardingStepper: React.FC = () => {
  const { state, theme, setLanguage, completeOnboarding, showToast } = useKora();
  const lang = state.settings.language;
  const dict = getDict(lang);

  const [step, setStep] = useState(1);
  const [name, setName] = useState(state.profile.name || '');
  const [focusGoal, setFocusGoal] = useState<FocusGoal>(state.profile.focusGoal || 'balance');
  const [reminderTime, setReminderTime] = useState(state.settings.reminderTime || '08:00');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const orderedTemplates = useMemo(() => {
    return [...HABIT_TEMPLATES].sort((a, b) => {
      const aMatch = a.category === focusGoal ? 0 : 1;
      const bMatch = b.category === focusGoal ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [focusGoal]);

  const selectedTemplates = useMemo(
    () => HABIT_TEMPLATES.filter((t) => selectedIds.includes(t.templateId)),
    [selectedIds]
  );

  const toggleTemplate = (templateId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(templateId)) {
        return prev.filter((id) => id !== templateId);
      }
      if (prev.length >= 3) {
        showToast(dict.onbMaxLimitToast);
        return prev;
      }
      return [...prev, templateId];
    });
  };

  const handleFinish = () => {
    completeOnboarding({
      name,
      focusGoal,
      reminderTime: reminderTime.trim() || '08:00',
      language: lang,
      selectedTemplates,
    });
  };

  const handleSkip = () => {
    completeOnboarding({
      name,
      focusGoal,
      reminderTime: reminderTime.trim() || '08:00',
      language: lang,
      selectedTemplates: [],
    });
  };

  const renderGoalIcon = (icon: string, active: boolean) => {
    const color = active ? theme.brand : theme.textSecondary;
    switch (icon) {
      case 'heart':
        return <Heart size={18} color={color} strokeWidth={2} />;
      case 'zap':
        return <Zap size={18} color={color} strokeWidth={2} />;
      case 'sparkles':
        return <Sparkles size={18} color={color} strokeWidth={2} />;
      default:
        return <Compass size={18} color={color} strokeWidth={2} />;
    }
  };

  const getGoalSub = (id: FocusGoal) => {
    switch (id) {
      case 'health':
        return dict.goalHealthSub;
      case 'focus':
        return dict.goalFocusSub;
      case 'mindfulness':
        return dict.goalMindfulnessSub;
      default:
        return dict.goalBalanceSub;
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.bg }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.shell}
      >
        {/* Top Stepper Header */}
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <KoraLogo size={26} color={theme.brand} />
            <Text style={[styles.wordmark, { color: theme.textPrimary }]}>kora</Text>
          </View>

          <View style={styles.topActions}>
            <View style={styles.langSwitch}>
              <SegmentedControl<Language>
                compact
                theme={theme}
                value={lang}
                onChange={setLanguage}
                options={[
                  { value: 'vi', label: 'VI' },
                  { value: 'en', label: 'EN' },
                ]}
              />
            </View>
            <Pressable
              onPress={handleSkip}
              style={({ pressed }) => [
                styles.skipBtn,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <Text style={[styles.skipText, { color: theme.textSecondary }]}>
                {dict.onbSkip}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Visual Stepper Indicator */}
        <View style={styles.stepperWrap}>
          <View style={styles.stepBars}>
            {Array.from({ length: TOTAL_STEPS }).map((_, idx) => {
              const sNum = idx + 1;
              const isDone = sNum < step;
              const isCurrent = sNum === step;
              return (
                <View
                  key={sNum}
                  style={[
                    styles.stepTrack,
                    {
                      backgroundColor:
                        isDone || isCurrent ? theme.brand : theme.surfaceHover,
                      opacity: isDone ? 0.55 : 1,
                    },
                  ]}
                />
              );
            })}
          </View>
          <Text style={[styles.stepCounter, { color: theme.textSecondary }]}>
            {dict.stepOf(step, TOTAL_STEPS)}
          </Text>
        </View>

        {/* Step Content */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {step === 1 && (
            <View style={styles.stepSection}>
              <View style={styles.heroBlock}>
                <Text style={[styles.stepTitle, { color: theme.textPrimary }]}>
                  {dict.onbStep1Title}
                </Text>
                <Text style={[styles.stepSub, { color: theme.textSecondary }]}>
                  {dict.onbStep1Sub}
                </Text>
              </View>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.card },
                  !theme.isDark && styles.softShadow,
                ]}
              >
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  {dict.onbNameLabel}
                </Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder={dict.onbNamePlaceholder}
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.nameInput,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      color: theme.textPrimary,
                    },
                  ]}
                />
              </View>

              <View style={styles.goalBlock}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  {dict.onbGoalLabel}
                </Text>
                <View style={styles.goalGrid}>
                  {GOAL_CARDS.map((g) => {
                    const active = focusGoal === g.id;
                    return (
                      <Pressable
                        key={g.id}
                        onPress={() => setFocusGoal(g.id)}
                        style={({ pressed }) => [
                          styles.goalCard,
                          {
                            backgroundColor: theme.card,
                            borderColor: active ? theme.brand : 'transparent',
                            borderWidth: 1.5,
                            opacity: pressed ? 0.85 : 1,
                          },
                          !theme.isDark && styles.softShadow,
                        ]}
                      >
                        <View
                          style={[
                            styles.goalIconBox,
                            {
                              backgroundColor: active
                                ? theme.brandLight
                                : theme.surfaceSubtle,
                            },
                          ]}
                        >
                          {renderGoalIcon(g.icon, active)}
                        </View>
                        <Text
                          style={[
                            styles.goalTitle,
                            { color: active ? theme.brand : theme.textPrimary },
                          ]}
                        >
                          {getFocusGoalLabel(lang, g.id)}
                        </Text>
                        <Text
                          style={[styles.goalSub, { color: theme.textSecondary }]}
                        >
                          {getGoalSub(g.id)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          )}

          {step === 2 && (
            <View style={styles.stepSection}>
              <View style={styles.heroBlock}>
                <Text style={[styles.stepTitle, { color: theme.textPrimary }]}>
                  {dict.onbStep2Title}
                </Text>
                <Text style={[styles.stepSub, { color: theme.textSecondary }]}>
                  {dict.onbStep2Sub}
                </Text>
              </View>

              <View style={styles.presetList}>
                {REMINDER_PRESETS.map((p) => {
                  const active = reminderTime === p.time;
                  return (
                    <Pressable
                      key={p.time}
                      onPress={() => setReminderTime(p.time)}
                      style={({ pressed }) => [
                        styles.presetCard,
                        {
                          backgroundColor: theme.card,
                          borderColor: active ? theme.brand : 'transparent',
                          borderWidth: 1.5,
                          opacity: pressed ? 0.85 : 1,
                        },
                        !theme.isDark && styles.softShadow,
                      ]}
                    >
                      <View
                        style={[
                          styles.presetIcon,
                          {
                            backgroundColor: active
                              ? theme.brandLight
                              : theme.surfaceSubtle,
                          },
                        ]}
                      >
                        <Clock
                          size={18}
                          color={active ? theme.brand : theme.textSecondary}
                          strokeWidth={2}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.presetTitle,
                            { color: active ? theme.brand : theme.textPrimary },
                          ]}
                        >
                          {dict[p.labelKey]}
                        </Text>
                        <Text
                          style={[
                            styles.presetTime,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {p.time}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.radioOuter,
                          {
                            borderColor: active ? theme.brand : theme.lineMuted,
                            backgroundColor: active ? theme.brand : 'transparent',
                          },
                        ]}
                      >
                        {active && <Check size={13} color="#FFFFFF" strokeWidth={3} />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.card },
                  !theme.isDark && styles.softShadow,
                ]}
              >
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  {dict.onbCustomTime}
                </Text>
                <TextInput
                  value={reminderTime}
                  onChangeText={setReminderTime}
                  maxLength={5}
                  placeholder="08:00"
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.nameInput,
                    styles.tabular,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      color: theme.textPrimary,
                    },
                  ]}
                />
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={styles.stepSection}>
              <View style={styles.heroBlock}>
                <View style={styles.step3Head}>
                  <Text style={[styles.stepTitle, { color: theme.textPrimary, flex: 1 }]}>
                    {dict.onbStep3Title}
                  </Text>
                  <View
                    style={[styles.countPill, { backgroundColor: theme.brandLight }]}
                  >
                    <Text style={[styles.countPillText, { color: theme.brand }]}>
                      {dict.onbSelectedCount(selectedIds.length)}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.stepSub, { color: theme.textSecondary }]}>
                  {dict.onbStep3Sub}
                </Text>
              </View>

              <View style={styles.tplList}>
                {orderedTemplates.slice(0, 7).map((tpl) => {
                  const selected = selectedIds.includes(tpl.templateId);
                  const pastel = getPastel(tpl.color, theme.isDark);
                  const title = lang === 'vi' ? tpl.nameVi : tpl.nameEn;
                  const unit = lang === 'vi' ? tpl.unitVi : tpl.unitEn;
                  const benefit = lang === 'vi' ? tpl.benefitVi : tpl.benefitEn;
                  const meta =
                    tpl.type === 'counter'
                      ? `${getTimeOfDayLabel(lang, tpl.timeOfDay)} · ${tpl.target} ${unit}`
                      : `${getTimeOfDayLabel(lang, tpl.timeOfDay)} · ${tpl.duration} ${dict.minUnit}`;
                  return (
                    <Pressable
                      key={tpl.templateId}
                      onPress={() => toggleTemplate(tpl.templateId)}
                      style={({ pressed }) => [
                        styles.tplRow,
                        {
                          backgroundColor: theme.card,
                          borderColor: selected ? theme.brand : 'transparent',
                          borderWidth: 1.5,
                          opacity: pressed ? 0.85 : 1,
                        },
                        !theme.isDark && styles.softShadow,
                      ]}
                    >
                      <View
                        style={[styles.tplIcon, { backgroundColor: pastel.bg }]}
                      >
                        <HabitIcon name={tpl.icon} size={19} color={pastel.fg} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text
                          style={[styles.tplTitle, { color: theme.textPrimary }]}
                        >
                          {title}
                        </Text>
                        <Text
                          style={[styles.tplMeta, { color: theme.textSecondary }]}
                        >
                          {meta}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.tplMeta,
                            { color: theme.isDark ? '#34D399' : '#059669' },
                          ]}
                        >
                          → {benefit}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.radioOuter,
                          {
                            borderColor: selected ? theme.brand : theme.lineMuted,
                            backgroundColor: selected ? theme.brand : 'transparent',
                          },
                        ]}
                      >
                        {selected && <Check size={13} color="#FFFFFF" strokeWidth={3} />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {step === 4 && (
            <View style={styles.stepSection}>
              <View style={styles.readyCenter}>
                <View
                  style={[styles.readyBadge, { backgroundColor: theme.brandLight }]}
                >
                  <KoraLogo size={42} color={theme.brand} />
                </View>
                <Text
                  style={[
                    styles.stepTitle,
                    { color: theme.textPrimary, textAlign: 'center' },
                  ]}
                >
                  {dict.onbStep4Title}
                </Text>
                <Text
                  style={[
                    styles.stepSub,
                    { color: theme.textSecondary, textAlign: 'center' },
                  ]}
                >
                  {dict.onbStep4Sub}
                </Text>
              </View>

              <View
                style={[
                  styles.summaryCard,
                  { backgroundColor: theme.card },
                  !theme.isDark && styles.softShadow,
                ]}
              >
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryKey, { color: theme.textSecondary }]}>
                    {dict.onbSummaryProfile}
                  </Text>
                  <Text style={[styles.summaryVal, { color: theme.textPrimary }]}>
                    {name.trim() || 'Kora Explorer'}
                  </Text>
                </View>
                <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryKey, { color: theme.textSecondary }]}>
                    {dict.onbSummaryGoal}
                  </Text>
                  <Text style={[styles.summaryVal, { color: theme.brand }]}>
                    {getFocusGoalLabel(lang, focusGoal)}
                  </Text>
                </View>
                <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryKey, { color: theme.textSecondary }]}>
                    {dict.onbSummaryReminder}
                  </Text>
                  <Text
                    style={[
                      styles.summaryVal,
                      styles.tabular,
                      { color: theme.textPrimary },
                    ]}
                  >
                    {reminderTime || '08:00'}
                  </Text>
                </View>
                <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />
                <View style={styles.summaryHabitsBlock}>
                  <Text style={[styles.summaryKey, { color: theme.textSecondary }]}>
                    {dict.onbSummaryHabits}
                  </Text>
                  {selectedTemplates.length === 0 ? (
                    <Text style={[styles.blankText, { color: theme.textSecondary }]}>
                      {dict.onbBlankStart}
                    </Text>
                  ) : (
                    <View style={styles.chipWrap}>
                      {selectedTemplates.map((t) => {
                        const pastel = getPastel(t.color, theme.isDark);
                        return (
                          <View
                            key={t.templateId}
                            style={[
                              styles.habitChip,
                              { backgroundColor: theme.surfaceSubtle },
                            ]}
                          >
                            <HabitIcon name={t.icon} size={13} color={pastel.fg} />
                            <Text
                              style={[
                                styles.habitChipText,
                                { color: theme.textPrimary },
                              ]}
                            >
                              {lang === 'vi' ? t.nameVi : t.nameEn}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Bottom Action Footer */}
        <View style={styles.footer}>
          {step > 1 && (
            <Pressable
              onPress={() => setStep((s) => Math.max(1, s - 1))}
              style={({ pressed }) => [
                styles.backBtn,
                {
                  backgroundColor: theme.card,
                  opacity: pressed ? 0.75 : 1,
                },
                !theme.isDark && styles.softShadow,
              ]}
            >
              <ArrowLeft size={18} color={theme.textPrimary} strokeWidth={2.2} />
              <Text style={[styles.backText, { color: theme.textPrimary }]}>
                {dict.onbBack}
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={() => {
              if (step < TOTAL_STEPS) setStep((s) => s + 1);
              else handleFinish();
            }}
            style={({ pressed }) => [
              styles.primaryBtnWrap,
              { flex: 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
            ]}
          >
            <LinearGradient
              colors={theme.brandGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>
                {step < TOTAL_STEPS ? dict.onbNext : dict.onbFinish}
              </Text>
              <ArrowRight size={17} color="#FFFFFF" strokeWidth={2.4} />
            </LinearGradient>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordmark: {
    fontFamily: FONTS.bold,
    fontSize: 19,
    letterSpacing: -0.4,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  langSwitch: {
    width: 82,
  },
  skipBtn: {
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  skipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
  },
  stepperWrap: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 14,
    gap: 6,
  },
  stepBars: {
    flexDirection: 'row',
    gap: 6,
  },
  stepTrack: {
    flex: 1,
    height: 4,
    borderRadius: 999,
  },
  stepCounter: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  stepSection: {
    gap: 18,
  },
  heroBlock: {
    gap: 6,
  },
  stepTitle: {
    fontFamily: FONTS.bold,
    fontSize: 24,
    letterSpacing: -0.4,
  },
  stepSub: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    borderRadius: RADII.card,
    padding: 16,
    gap: 10,
  },
  softShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  fieldLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  nameInput: {
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FONTS.medium,
    fontSize: 15,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  goalBlock: {
    gap: 10,
  },
  goalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  goalCard: {
    width: '48%',
    flexGrow: 1,
    borderRadius: RADII.card,
    padding: 14,
    gap: 8,
  },
  goalIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  goalSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  presetList: {
    gap: 10,
  },
  presetCard: {
    borderRadius: RADII.card,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  presetIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
  },
  presetTime: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  step3Head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  countPillText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  tplList: {
    gap: 10,
  },
  tplRow: {
    borderRadius: RADII.card,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tplIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tplTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  tplMeta: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 2,
  },
  readyCenter: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 10,
  },
  readyBadge: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  summaryCard: {
    borderRadius: RADII.card,
    padding: 16,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryKey: {
    fontFamily: FONTS.medium,
    fontSize: 13,
  },
  summaryVal: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  divider: {
    height: 1,
  },
  summaryHabitsBlock: {
    gap: 10,
  },
  blankText: {
    fontFamily: FONTS.regular,
    fontSize: 13,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  habitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  habitChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
  },
  backText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  primaryBtnWrap: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 14,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
});

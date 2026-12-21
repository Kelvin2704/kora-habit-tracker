import React, { useMemo, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Award,
  BellOff,
  Check,
  Leaf,
  MoreVertical,
  Plus,
  Sparkles,
  X,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getBlurBackdropStyle,
  getGlassCardStyle,
  getOutlinedBrandStyle,
  getPastel,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict, getTimeOfDayLabel } from '../i18n/translations';
import { Habit, HabitTemplate, TimeOfDay } from '../types/habit';
import { HABIT_TEMPLATES } from '../data/templates';
import { AnimatedFilterStage } from '../components/AnimatedFilterStage';
import { FolderTabsSheet } from '../components/FolderTabsSheet';
import { HabitIcon } from '../components/HabitIcon';
import { MiniFlame } from '../components/KoraLogo';

interface HabitsScreenProps {
  onOpenHabitDetail: (habitId: string) => void;
  onOpenQuickActions: (habit: Habit) => void;
  onOpenCreateHabit: () => void;
}

type HabitsTab = 'active' | 'mastered' | 'archived';
type PeriodFilter = 'All' | TimeOfDay;

const WEB_OUTLINE_NONE =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined;

const PERIOD_FILTERS: PeriodFilter[] = [
  'All',
  'Anytime',
  'Morning',
  'Afternoon',
  'Evening',
];

export const HabitsScreen: React.FC<HabitsScreenProps> = ({
  onOpenHabitDetail,
  onOpenQuickActions,
  onOpenCreateHabit,
}) => {
  const {
    state,
    theme,
    activeHabits,
    archivedHabits,
    masteredHabits,
    isGuestMode,
    guestHabitLimit,
    getAutonomyProgress,
    getHabitStreak,
    getHabit30DayRate,
    addHabitFromTemplate,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);

  const [subTab, setSubTab] = useState<HabitsTab>('active');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('All');
  const [selectedTemplate, setSelectedTemplate] = useState<HabitTemplate | null>(null);

  const filteredActive = useMemo(() => {
    if (periodFilter === 'All') return activeHabits;
    return activeHabits.filter((h) => h.timeOfDay === periodFilter);
  }, [activeHabits, periodFilter]);

  const activeTemplateIds = useMemo(
    () => new Set(activeHabits.map((h) => h.templateId).filter(Boolean)),
    [activeHabits]
  );

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {dict.habitsTitle}
          </Text>
          <View style={[BADGE_XS, { backgroundColor: theme.brandLight }]}>
            <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
              {dict.habitsCountBadge(activeHabits.length, isGuestMode, guestHabitLimit)}
            </Text>
          </View>
        </View>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {dict.habitsSub}
        </Text>
      </View>

      {/* Active / Mastered / Archived Connected Folder Tabs + Sheet */}
      <FolderTabsSheet<HabitsTab>
        theme={theme}
        activeKey={subTab}
        onChange={setSubTab}
        tabs={[
          { key: 'active', label: `${dict.tabActive} (${activeHabits.length})` },
          {
            key: 'mastered',
            label: `${dict.tabMastered} (${masteredHabits.length})`,
          },
          {
            key: 'archived',
            label: `${dict.tabArchived} (${archivedHabits.length})`,
          },
        ]}
      >
        {subTab === 'active' ? (
        <View style={styles.sheetSectionGap}>
          {/* Time of Day Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {PERIOD_FILTERS.map((p) => {
              const active = periodFilter === p;
              const label =
                p === 'All' ? dict.allPeriods : getTimeOfDayLabel(lang, p);
              return (
                <Pressable
                  key={p}
                  onPress={() => setPeriodFilter(p)}
                  style={({ pressed }) => [
                    styles.filterChip,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    {
                      backgroundColor: active
                        ? theme.brandLight
                        : theme.surfaceSubtle,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: active ? theme.brand : theme.textSecondary },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Active Habit List with smooth filter transition */}
          <AnimatedFilterStage
            filterKey={periodFilter}
            orderIndex={PERIOD_FILTERS.indexOf(periodFilter)}
            backgroundColor={theme.isGlass ? 'transparent' : theme.card}
          >
          {filteredActive.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.surfaceSubtle },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                {dict.noActiveHabits}
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                {dict.noActiveHabitsSub}
              </Text>
              <Pressable
                onPress={onOpenCreateHabit}
                style={({ pressed }) => [
                  styles.emptyBtn,
                  WEB_EASE_TRANSITION,
                  getOutlinedBrandStyle(theme),
                  { opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <Plus size={15} color={theme.brand} strokeWidth={2.5} />
                <Text style={[styles.emptyBtnText, { color: theme.brand }]}>
                  {dict.createFirstCta}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.list}>
              {filteredActive.map((h, idx) => {
                const pastel = getPastel(h.color, theme.isDark);
                const streak = getHabitStreak(h);
                const rate = getHabit30DayRate(h);
                const freqText =
                  h.days.length === 7
                    ? dict.everyDay
                    : dict.daysPerWk(h.days.length);
                const isLast = idx === filteredActive.length - 1;
                return (
                  <Pressable
                    key={h.id}
                    onPress={() => onOpenHabitDetail(h.id)}
                    style={(statePress) => {
                      const hovered = Boolean(
                        (statePress as { hovered?: boolean }).hovered
                      );
                      return [
                        styles.habitCard,
                        WEB_EASE_TRANSITION,
                        WEB_OUTLINE_NONE,
                        {
                          backgroundColor:
                            statePress.pressed || hovered
                              ? theme.surfaceSubtle
                              : 'transparent',
                          borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                          borderBottomColor: theme.lineMuted,
                        },
                      ];
                    }}
                  >
                    <View
                      style={[styles.iconBox, { backgroundColor: pastel.bg }]}
                    >
                      <HabitIcon name={h.icon} size={19} color={pastel.fg} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text
                        numberOfLines={1}
                        style={[styles.habitName, { color: theme.textPrimary }]}
                      >
                        {h.name}
                      </Text>
                      <View style={styles.metaRow}>
                        <Text
                          style={[styles.metaText, { color: theme.textSecondary }]}
                        >
                          {getTimeOfDayLabel(lang, h.timeOfDay)} · {freqText}
                        </Text>
                      </View>
                      <View style={styles.statsRow}>
                        <View style={styles.miniStat}>
                          <MiniFlame size={12} color={theme.amber} />
                          <Text
                            style={[styles.miniStatVal, { color: theme.amber }]}
                          >
                            {dict.streakShort(streak)}
                          </Text>
                        </View>
                        <Text style={[styles.dotSep, { color: theme.lineMuted }]}>
                          ·
                        </Text>
                        <Text style={[styles.miniStatVal, { color: theme.brand }]}>
                          {rate}%
                        </Text>
                        {h.autonomyStage === 'autonomy' && (() => {
                          const ap = getAutonomyProgress(h);
                          return (
                            <>
                              <Text style={[styles.dotSep, { color: theme.lineMuted }]}>·</Text>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                                <BellOff size={10.5} color="#0EA5E9" strokeWidth={2.3} />
                                <Text style={[styles.miniStatVal, { color: '#0284C7' }]}>
                                  {dict.autonomyBadgeShort(ap.daysCompleted, ap.targetDays)}
                                </Text>
                              </View>
                            </>
                          );
                        })()}
                      </View>
                      {Boolean(h.benefit) && (
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.metaText,
                            {
                              color: theme.isDark ? '#34D399' : '#059669',
                              marginTop: 1,
                            },
                          ]}
                        >
                          → {h.benefit}
                        </Text>
                      )}
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={dict.habitOptionsLabel(h.name)}
                      onPress={(e) => {
                        e.stopPropagation();
                        onOpenQuickActions(h);
                      }}
                      style={({ pressed }) => [
                        styles.moreBtn,
                        WEB_EASE_TRANSITION,
                        {
                          backgroundColor: pressed ? theme.surfaceSubtle : 'transparent',
                        },
                      ]}
                    >
                      <MoreVertical size={16} color={theme.textSecondary} />
                    </Pressable>
                  </Pressable>
                );
              })}
            </View>
          )}
          </AnimatedFilterStage>

          {/* Starter Template Library */}
          <View style={styles.librarySection}>
            <View>
              <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
                {dict.templateLibrary}
              </Text>
              <Text style={[styles.sectionSub, { color: theme.textSecondary }]}>
                {dict.templateLibrarySub}
              </Text>
            </View>

            <View style={styles.list}>
              {HABIT_TEMPLATES.map((tpl, idx) => {
                const isAdded = activeTemplateIds.has(tpl.templateId);
                const pastel = getPastel(tpl.color, theme.isDark);
                const name = lang === 'vi' ? tpl.nameVi : tpl.nameEn;
                const unit = lang === 'vi' ? tpl.unitVi : tpl.unitEn;
                const benefit = lang === 'vi' ? tpl.benefitVi : tpl.benefitEn;
                const isLast = idx === HABIT_TEMPLATES.length - 1;
                const detail =
                  tpl.type === 'counter'
                    ? `${getTimeOfDayLabel(lang, tpl.timeOfDay)} · ${tpl.target} ${unit}`
                    : `${getTimeOfDayLabel(lang, tpl.timeOfDay)} · ${tpl.duration} ${dict.minUnit}`;
                return (
                  <Pressable
                    key={tpl.templateId}
                    onPress={() => setSelectedTemplate(tpl)}
                    style={(statePress) => {
                      const hovered = Boolean(
                        (statePress as { hovered?: boolean }).hovered
                      );
                      return [
                        styles.tplCard,
                        WEB_EASE_TRANSITION,
                        WEB_OUTLINE_NONE,
                        {
                          backgroundColor:
                            statePress.pressed || hovered
                              ? theme.surfaceSubtle
                              : 'transparent',
                          borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                          borderBottomColor: theme.lineMuted,
                        },
                      ];
                    }}
                  >
                    <View
                      style={[styles.iconBox, { backgroundColor: pastel.bg }]}
                    >
                      <HabitIcon name={tpl.icon} size={19} color={pastel.fg} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        numberOfLines={1}
                        style={[styles.habitName, { color: theme.textPrimary }]}
                      >
                        {name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.metaText, { color: theme.textSecondary }]}
                      >
                        {detail}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.metaText,
                          { color: theme.isDark ? '#34D399' : '#059669' },
                        ]}
                      >
                        → {benefit}
                      </Text>
                    </View>
                    <Pressable
                      disabled={isAdded}
                      onPress={(e) => {
                        e.stopPropagation();
                        addHabitFromTemplate(tpl);
                      }}
                      style={({ pressed }) => [
                        BADGE_XS,
                        styles.addTplBtn,
                        WEB_EASE_TRANSITION,
                        isAdded
                          ? { backgroundColor: theme.surfaceSubtle }
                          : getOutlinedBrandStyle(theme),
                        { opacity: pressed ? 0.72 : 1 },
                      ]}
                    >
                      {isAdded ? (
                        <>
                          <Check
                            size={12}
                            color={theme.textSecondary}
                            strokeWidth={2.5}
                          />
                          <Text
                            style={[
                              BADGE_XS_TEXT,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {dict.addedTemplate}
                          </Text>
                        </>
                      ) : (
                        <>
                          <Plus size={12} color={theme.brand} strokeWidth={2.5} />
                          <Text
                            style={[BADGE_XS_TEXT, { color: theme.brand }]}
                          >
                            {dict.addTemplate}
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      ) : subTab === 'mastered' ? (
        masteredHabits.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surfaceSubtle },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              {dict.noMasteredHabits}
            </Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              {dict.noMasteredHabitsSub}
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {masteredHabits.map((h, idx) => {
              const pastel = getPastel(h.color, theme.isDark);
              const isLast = idx === masteredHabits.length - 1;
              return (
                <Pressable
                  key={h.id}
                  onPress={() => onOpenHabitDetail(h.id)}
                  style={(statePress) => {
                    const hovered = Boolean(
                      (statePress as { hovered?: boolean }).hovered
                    );
                    return [
                      styles.habitCard,
                      WEB_EASE_TRANSITION,
                      WEB_OUTLINE_NONE,
                      {
                        backgroundColor:
                          statePress.pressed || hovered
                            ? theme.surfaceSubtle
                            : 'transparent',
                        borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                        borderBottomColor: theme.lineMuted,
                      },
                    ];
                  }}
                >
                  <View style={[styles.iconBox, { backgroundColor: pastel.bg }]}>
                    <HabitIcon name={h.icon} size={19} color={pastel.fg} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      numberOfLines={1}
                      style={[styles.habitName, { color: theme.textPrimary }]}
                    >
                      {h.name}
                    </Text>
                    {Boolean(h.benefit) && (
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.metaText,
                          { color: theme.isDark ? '#34D399' : '#059669' },
                        ]}
                      >
                        → {h.benefit}
                      </Text>
                    )}
                  </View>
                  <View
                    style={[
                      BADGE_XS,
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        backgroundColor: 'rgba(16, 185, 129, 0.14)',
                      },
                    ]}
                  >
                    <Award size={12} color="#10B981" strokeWidth={2.4} />
                    <Text style={[BADGE_XS_TEXT, { color: '#10B981' }]}>
                      {dict.masteredBadgePill}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )
      ) : archivedHabits.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.surfaceSubtle },
          ]}
        >
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
            {dict.noArchivedHabits}
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            {dict.noArchivedHabitsSub}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {archivedHabits.map((h, idx) => {
            const pastel = getPastel(h.color, theme.isDark);
            const isLast = idx === archivedHabits.length - 1;
            return (
              <Pressable
                key={h.id}
                onPress={() => onOpenHabitDetail(h.id)}
                style={(statePress) => {
                  const hovered = Boolean(
                    (statePress as { hovered?: boolean }).hovered
                  );
                  return [
                    styles.habitCard,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    {
                      backgroundColor:
                        statePress.pressed || hovered
                          ? theme.surfaceSubtle
                          : 'transparent',
                      borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                      borderBottomColor: theme.lineMuted,
                    },
                  ];
                }}
              >
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: pastel.bg, opacity: 0.7 },
                  ]}
                >
                  <HabitIcon name={h.icon} size={19} color={pastel.fg} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={1}
                    style={[styles.habitName, { color: theme.textPrimary }]}
                  >
                    {h.name}
                  </Text>
                  <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                    {getTimeOfDayLabel(lang, h.timeOfDay)}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={dict.habitOptionsLabel(h.name)}
                  onPress={(e) => {
                    e.stopPropagation();
                    onOpenQuickActions(h);
                  }}
                  style={({ pressed }) => [
                    styles.moreBtn,
                    WEB_EASE_TRANSITION,
                    {
                      backgroundColor: pressed ? theme.surfaceSubtle : 'transparent',
                    },
                  ]}
                >
                  <MoreVertical size={16} color={theme.textSecondary} />
                </Pressable>
              </Pressable>
            );
          })}
        </View>
      )}
      </FolderTabsSheet>

      {/* Template Preview / Detail Modal */}
      {selectedTemplate && (() => {
        const tpl = selectedTemplate;
        const pastel = getPastel(tpl.color, theme.isDark);
        const tplName = lang === 'vi' ? tpl.nameVi : tpl.nameEn;
        const tplNote = lang === 'vi' ? tpl.noteVi : tpl.noteEn;
        const tplBenefit = lang === 'vi' ? tpl.benefitVi : tpl.benefitEn;
        const tplLite = lang === 'vi' ? tpl.liteLabelVi : tpl.liteLabelEn;
        const tplUnit = lang === 'vi' ? tpl.unitVi : tpl.unitEn;
        const isAdded = activeTemplateIds.has(tpl.templateId);
        const freqText =
          tpl.days.length === 7 ? dict.everyDay : dict.daysPerWk(tpl.days.length);
        const metaLine =
          tpl.type === 'counter'
            ? `${getTimeOfDayLabel(lang, tpl.timeOfDay)} · ${tpl.target} ${tplUnit} · ${freqText}`
            : `${getTimeOfDayLabel(lang, tpl.timeOfDay)} · ${tpl.time || '08:00'} (${tpl.duration} ${dict.minUnit}) · ${freqText}`;
        const compounding30 =
          tpl.type === 'counter'
            ? dict.compounding30dReps(tpl.target * 30, tplUnit)
            : dict.compounding30dMins(tpl.duration * 30);

        return (
          <Modal
            visible
            transparent
            animationType="slide"
            onRequestClose={() => setSelectedTemplate(null)}
          >
            <Pressable
              style={[styles.tplModalBackdrop, getBlurBackdropStyle(theme.isDark)]}
              onPress={() => setSelectedTemplate(null)}
            >
              <Pressable
                onPress={(e) => e.stopPropagation()}
                style={[
                  styles.tplModalSheet,
                  { backgroundColor: theme.card },
                  getGlassCardStyle(theme),
                ]}
              >
                <View style={[styles.tplModalHandle, { backgroundColor: theme.surfaceHover }]} />

                <View style={styles.tplModalHeader}>
                  <View style={[styles.tplModalIconBox, { backgroundColor: pastel.bg }]}>
                    <HabitIcon name={tpl.icon} size={24} color={pastel.fg} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[styles.tplModalTitle, { color: theme.textPrimary }]}>
                      {tplName}
                    </Text>
                    <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                      {metaLine}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setSelectedTemplate(null)}
                    style={[styles.tplCloseBtn, { backgroundColor: theme.surfaceSubtle }]}
                  >
                    <X size={18} color={theme.textSecondary} strokeWidth={2.2} />
                  </Pressable>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ gap: 10, paddingBottom: 8 }}
                >
                  <View style={[styles.tplInfoCard, { backgroundColor: theme.surfaceSubtle }]}>
                    <Text style={[styles.tplInfoLabel, { color: theme.textSecondary }]}>
                      {dict.templateDetailDescLabel.toUpperCase()}
                    </Text>
                    <Text style={[styles.tplInfoText, { color: theme.textPrimary }]}>
                      {tplNote}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.tplInfoCard,
                      {
                        backgroundColor: theme.isDark
                          ? 'rgba(16, 185, 129, 0.14)'
                          : 'rgba(16, 185, 129, 0.08)',
                      },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Sparkles size={14} color="#10B981" strokeWidth={2.3} />
                      <Text style={[styles.tplInfoLabel, { color: '#10B981', marginBottom: 0 }]}>
                        {dict.benefitCardTitle.toUpperCase()}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.tplInfoText,
                        { color: theme.textPrimary, fontFamily: FONTS.semiBold },
                      ]}
                    >
                      {tplBenefit}
                    </Text>
                    <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                      {compounding30}
                    </Text>
                  </View>

                  {Boolean(tplLite) && (
                    <View style={[styles.tplInfoCard, { backgroundColor: theme.creamAccent }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Leaf size={14} color="#10B981" strokeWidth={2.3} />
                        <Text style={[styles.tplInfoLabel, { color: '#059669', marginBottom: 0 }]}>
                          {dict.liteModeTitle.toUpperCase()}
                        </Text>
                      </View>
                      <Text style={[styles.tplInfoText, { color: theme.textPrimary }]}>
                        {tplLite}
                      </Text>
                    </View>
                  )}
                </ScrollView>

                <View style={[styles.tplModalFooter, { borderTopColor: theme.lineMuted }]}>
                  <Pressable
                    disabled={isAdded}
                    onPress={() => {
                      addHabitFromTemplate(tpl);
                      setSelectedTemplate(null);
                    }}
                    style={({ pressed }) => [{ opacity: isAdded ? 0.65 : pressed ? 0.85 : 1 }]}
                  >
                    <LinearGradient
                      colors={
                        isAdded
                          ? [theme.surfaceSubtle, theme.surfaceSubtle]
                          : theme.brandGradient
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.tplAddPrimaryBtn}
                    >
                      {!isAdded && <Plus size={16} color="#FFFFFF" strokeWidth={2.6} />}
                      <Text
                        style={[
                          styles.tplAddPrimaryText,
                          isAdded && { color: theme.textSecondary },
                        ]}
                      >
                        {isAdded
                          ? dict.templateDetailAlreadyAdded
                          : dict.templateDetailAddBtn}
                      </Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              </Pressable>
            </Pressable>
          </Modal>
        );
      })()}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
    gap: 16,
  },
  header: {
    paddingTop: 4,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    marginTop: 2,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  filterChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  list: {
    gap: 0,
  },
  sheetSectionGap: {
    gap: 12,
  },
  habitCard: {
    marginHorizontal: -8,
    paddingHorizontal: 8,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tplCard: {
    marginHorizontal: -8,
    paddingHorizontal: 8,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  softShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitName: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  miniStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniStatVal: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  dotSep: {
    fontSize: 12,
  },
  moreBtn: {
    width: 34,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  librarySection: {
    marginTop: 8,
    gap: 12,
  },
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
  },
  sectionSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 2,
  },
  addTplBtn: {
    gap: 4,
  },
  emptyCard: {
    borderRadius: RADII.card,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
  },
  emptySub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.pill,
  },
  emptyBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  tplModalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  tplModalSheet: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    maxHeight: '85%',
    borderTopLeftRadius: RADII.sheet,
    borderTopRightRadius: RADII.sheet,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 22,
    gap: 12,
  },
  tplModalHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 4,
  },
  tplModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tplModalIconBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tplModalTitle: {
    fontFamily: FONTS.bold,
    fontSize: 18,
  },
  tplCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tplInfoCard: {
    borderRadius: RADII.input,
    padding: 14,
    gap: 5,
  },
  tplInfoLabel: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  tplInfoText: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  tplModalFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  tplAddPrimaryBtn: {
    height: 46,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  tplAddPrimaryText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14.5,
  },
});

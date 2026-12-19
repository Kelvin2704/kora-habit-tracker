import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Check,
  MoreVertical,
  Plus,
} from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getDarkRimStyle,
  getGlassCardStyle,
  getOutlinedBrandStyle,
  getPastel,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict, getTimeOfDayLabel } from '../i18n/translations';
import { Habit, TimeOfDay } from '../types/habit';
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

type HabitsTab = 'active' | 'archived';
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
    isGuestMode,
    guestHabitLimit,
    getHabitStreak,
    getHabit30DayRate,
    addHabitFromTemplate,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);

  const [subTab, setSubTab] = useState<HabitsTab>('active');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('All');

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

      {/* Active / Archived Connected Folder Tabs + Sheet */}
      <FolderTabsSheet<HabitsTab>
        theme={theme}
        activeKey={subTab}
        onChange={setSubTab}
        tabs={[
          { key: 'active', label: `${dict.tabActive} (${activeHabits.length})` },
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
              {filteredActive.map((h) => {
                const pastel = getPastel(h.color, theme.isDark);
                const streak = getHabitStreak(h);
                const rate = getHabit30DayRate(h);
                const freqText =
                  h.days.length === 7
                    ? dict.everyDay
                    : dict.daysPerWk(h.days.length);
                return (
                  <Pressable
                    key={h.id}
                    onPress={() => onOpenHabitDetail(h.id)}
                    style={({ pressed }) => [
                      styles.habitCard,
                      WEB_EASE_TRANSITION,
                      {
                        backgroundColor: theme.surfaceSubtle,
                        opacity: pressed ? 0.9 : 1,
                        transform: [{ scale: pressed ? 0.985 : 1 }],
                      },
                      getDarkRimStyle(theme),
                    ]}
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
                      </View>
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
              {HABIT_TEMPLATES.map((tpl) => {
                const isAdded = activeTemplateIds.has(tpl.templateId);
                const pastel = getPastel(tpl.color, theme.isDark);
                const name = lang === 'vi' ? tpl.nameVi : tpl.nameEn;
                const unit = lang === 'vi' ? tpl.unitVi : tpl.unitEn;
                const detail =
                  tpl.type === 'counter'
                    ? `${getTimeOfDayLabel(lang, tpl.timeOfDay)} · ${tpl.target} ${unit}`
                    : `${getTimeOfDayLabel(lang, tpl.timeOfDay)} · ${tpl.duration} ${dict.minUnit}`;
                return (
                  <View
                    key={tpl.templateId}
                    style={[
                      styles.tplCard,
                      { backgroundColor: theme.surfaceSubtle },
                      getDarkRimStyle(theme),
                    ]}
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
                    </View>
                    <Pressable
                      disabled={isAdded}
                      onPress={() => addHabitFromTemplate(tpl)}
                      style={({ pressed }) => [
                        BADGE_XS,
                        styles.addTplBtn,
                        WEB_EASE_TRANSITION,
                        isAdded
                          ? { backgroundColor: theme.card }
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
                  </View>
                );
              })}
            </View>
          </View>
        </View>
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
          {archivedHabits.map((h) => {
            const pastel = getPastel(h.color, theme.isDark);
            return (
              <Pressable
                key={h.id}
                onPress={() => onOpenHabitDetail(h.id)}
                style={({ pressed }) => [
                  styles.habitCard,
                  WEB_EASE_TRANSITION,
                  { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.9 : 1 },
                  getDarkRimStyle(theme),
                ]}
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
    gap: 10,
  },
  sheetSectionGap: {
    gap: 12,
  },
  habitCard: {
    borderRadius: RADII.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tplCard: {
    borderRadius: RADII.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
});

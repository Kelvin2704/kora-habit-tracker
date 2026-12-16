import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Archive,
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import { FONTS, getGlassCardStyle, getPastel, RADII } from '../theme/tokens';
import { getDict, getTimeOfDayLabel } from '../i18n/translations';
import { TimeOfDay } from '../types/habit';
import { HABIT_TEMPLATES } from '../data/templates';
import { SegmentedControl } from '../components/SegmentedControl';
import { HabitIcon } from '../components/HabitIcon';
import { MiniFlame } from '../components/KoraLogo';

interface HabitsScreenProps {
  onOpenHabitDetail: (habitId: string) => void;
  onOpenEditHabit: (habitId: string) => void;
  onOpenCreateHabit: () => void;
}

type HabitsTab = 'active' | 'archived';
type PeriodFilter = 'All' | TimeOfDay;

const PERIOD_FILTERS: PeriodFilter[] = [
  'All',
  'Anytime',
  'Morning',
  'Afternoon',
  'Evening',
];

export const HabitsScreen: React.FC<HabitsScreenProps> = ({
  onOpenHabitDetail,
  onOpenEditHabit,
  onOpenCreateHabit,
}) => {
  const {
    state,
    theme,
    activeHabits,
    archivedHabits,
    getHabitStreak,
    getHabit30DayRate,
    addHabitFromTemplate,
    archiveHabit,
    restoreHabit,
    deleteHabit,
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
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          {dict.habitsTitle}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {dict.habitsSub}
        </Text>
      </View>

      {/* Active / Archived Segmented Control */}
      <SegmentedControl<HabitsTab>
        theme={theme}
        value={subTab}
        onChange={setSubTab}
        options={[
          { value: 'active', label: `${dict.tabActive} (${activeHabits.length})` },
          {
            value: 'archived',
            label: `${dict.tabArchived} (${archivedHabits.length})`,
          },
        ]}
      />

      {subTab === 'active' ? (
        <>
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
                    {
                      backgroundColor: active ? theme.card : theme.surfaceSubtle,
                      opacity: pressed ? 0.78 : 1,
                    },
                    active && !theme.isDark && !theme.isGlass && styles.softShadow,
              getGlassCardStyle(theme),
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

          {/* Active Habit List */}
          {filteredActive.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.card },
                !theme.isDark && !theme.isGlass && styles.softShadow,
              getGlassCardStyle(theme),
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
                  {
                    backgroundColor: theme.brandLight,
                    opacity: pressed ? 0.75 : 1,
                  },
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
                      {
                        backgroundColor: theme.card,
                        opacity: pressed ? 0.88 : 1,
                      },
                      !theme.isDark && !theme.isGlass && styles.softShadow,
              getGlassCardStyle(theme),
                    ]}
                  >
                    <View
                      style={[styles.iconBox, { backgroundColor: pastel.bg }]}
                    >
                      <HabitIcon name={h.icon} size={20} color={pastel.fg} />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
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
                    <View style={styles.cardActions}>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          onOpenEditHabit(h.id);
                        }}
                        style={({ pressed }) => [
                          styles.iconBtn,
                          {
                            backgroundColor: theme.surfaceSubtle,
                            opacity: pressed ? 0.7 : 1,
                          },
                        ]}
                      >
                        <Pencil
                          size={15}
                          color={theme.textSecondary}
                          strokeWidth={2}
                        />
                      </Pressable>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          archiveHabit(h.id);
                        }}
                        style={({ pressed }) => [
                          styles.iconBtn,
                          {
                            backgroundColor: theme.surfaceSubtle,
                            opacity: pressed ? 0.7 : 1,
                          },
                        ]}
                      >
                        <Archive
                          size={15}
                          color={theme.textSecondary}
                          strokeWidth={2}
                        />
                      </Pressable>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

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
                      { backgroundColor: theme.card },
                      !theme.isDark && !theme.isGlass && styles.softShadow,
              getGlassCardStyle(theme),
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
                        styles.addTplBtn,
                        {
                          backgroundColor: isAdded
                            ? theme.surfaceSubtle
                            : theme.brandLight,
                          opacity: pressed ? 0.72 : 1,
                        },
                      ]}
                    >
                      {isAdded ? (
                        <>
                          <Check
                            size={13}
                            color={theme.textSecondary}
                            strokeWidth={2.5}
                          />
                          <Text
                            style={[
                              styles.addTplText,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {dict.addedTemplate}
                          </Text>
                        </>
                      ) : (
                        <>
                          <Plus size={13} color={theme.brand} strokeWidth={2.5} />
                          <Text
                            style={[styles.addTplText, { color: theme.brand }]}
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
        </>
      ) : archivedHabits.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.card },
            !theme.isDark && styles.softShadow,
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
              <View
                key={h.id}
                style={[
                  styles.habitCard,
                  { backgroundColor: theme.card },
                  !theme.isDark && styles.softShadow,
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
                <View style={styles.cardActions}>
                  <Pressable
                    onPress={() => restoreHabit(h.id)}
                    style={({ pressed }) => [
                      styles.iconBtn,
                      {
                        backgroundColor: theme.brandLight,
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    <RotateCcw size={15} color={theme.brand} strokeWidth={2.2} />
                  </Pressable>
                  <Pressable
                    onPress={() => deleteHabit(h.id)}
                    style={({ pressed }) => [
                      styles.iconBtn,
                      {
                        backgroundColor: theme.surfaceSubtle,
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    <Trash2 size={15} color={theme.danger} strokeWidth={2} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 120,
    gap: 16,
  },
  header: {
    paddingTop: 4,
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
  habitCard: {
    borderRadius: RADII.card,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tplCard: {
    borderRadius: RADII.card,
    padding: 13,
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
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitName: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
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
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addTplText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  emptyCard: {
    borderRadius: RADII.card,
    padding: 28,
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
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  emptyBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
});

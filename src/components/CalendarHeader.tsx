import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import { FONTS, getGlassCardStyle, RADII } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import {
  addDays,
  formatMonthYear,
  formatRangeLabel,
  getMondayOfWeek,
  getToday,
  getTodayKey,
  getWeekdayLabels,
  isFutureDate,
  parseDateKey,
  toDateKey,
} from '../utils/dates';

export const CalendarHeader: React.FC = () => {
  const {
    state,
    theme,
    selectedDateKey,
    setSelectedDateKey,
    getScheduledHabitsForDate,
    getLog,
    isHabitCompleted,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const today = getToday();
  const todayKey = getTodayKey();

  const [weekAnchor, setWeekAnchor] = useState<Date>(() =>
    getMondayOfWeek(parseDateKey(selectedDateKey))
  );
  const [monthCursor, setMonthCursor] = useState<Date>(() => {
    const d = parseDateKey(selectedDateKey);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [expanded, setExpanded] = useState(false);

  const weekdayLabels = getWeekdayLabels(lang);

  const handleSelectDay = (key: string) => {
    setSelectedDateKey(key);
    const d = parseDateKey(key);
    setWeekAnchor(getMondayOfWeek(d));
    setMonthCursor(new Date(d.getFullYear(), d.getMonth(), 1));
  };

  const handleShift = (dir: number) => {
    if (expanded) {
      setMonthCursor(
        new Date(monthCursor.getFullYear(), monthCursor.getMonth() + dir, 1)
      );
    } else {
      const next = addDays(weekAnchor, dir * 7);
      setWeekAnchor(next);
      setMonthCursor(new Date(next.getFullYear(), next.getMonth(), 1));
    }
  };

  const handleJumpToday = () => {
    handleSelectDay(todayKey);
  };

  const showJumpToday =
    selectedDateKey !== todayKey ||
    toDateKey(weekAnchor) !== toDateKey(getMondayOfWeek(today));

  const rangeTitle = expanded
    ? formatMonthYear(monthCursor, lang)
    : formatRangeLabel(weekAnchor, lang);

  const renderDots = (dateKey: string) => {
    const scheduled = getScheduledHabitsForDate(dateKey);
    if (scheduled.length === 0) return <View style={styles.dotsRow} />;
    const future = isFutureDate(dateKey);
    return (
      <View style={[styles.dotsRow, future && { opacity: 0.45 }]}>
        {scheduled.slice(0, 3).map((h) => {
          let dotColor = theme.lineMuted;
          if (!future) {
            const log = getLog(dateKey, h.id);
            if (isHabitCompleted(h, log)) dotColor = theme.mint;
            else if (log.skipped) dotColor = theme.amber;
          }
          return (
            <View
              key={h.id}
              style={[styles.dot, { backgroundColor: dotColor }]}
            />
          );
        })}
      </View>
    );
  };

  // Build Month Grid cells if expanded
  const renderMonthGrid = () => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);

    const rows: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }

    return (
      <View
        style={[
          styles.monthCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getGlassCardStyle(theme),
        ]}
      >
        <View style={styles.weekRow}>
          {weekdayLabels.map((w) => (
            <Text
              key={w}
              style={[styles.monthWeekday, { color: theme.textSecondary }]}
            >
              {w}
            </Text>
          ))}
        </View>
        {rows.map((row, rIdx) => (
          <View key={rIdx} style={styles.weekRow}>
            {row.map((day, cIdx) => {
              if (!day) return <View key={cIdx} style={styles.dayCol} />;
              const d = new Date(year, month, day);
              const key = toDateKey(d);
              const isSelected = key === selectedDateKey;
              const isTodayCell = key === todayKey;
              return (
                <Pressable
                  key={key}
                  onPress={() => handleSelectDay(key)}
                  style={styles.dayCol}
                >
                  <View
                    style={[
                      styles.monthCircle,
                      isSelected && { backgroundColor: theme.brand },
                      !isSelected &&
                        isTodayCell && {
                          borderWidth: 1.5,
                          borderColor: theme.brand,
                        },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNum,
                        {
                          fontSize: 13,
                          color: isSelected ? '#FFFFFF' : theme.textPrimary,
                        },
                      ]}
                    >
                      {day}
                    </Text>
                  </View>
                  {renderDots(key)}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  return (
    <View>
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => setExpanded((prev) => !prev)}
          style={styles.rangeTrigger}
        >
          <Text style={[styles.rangeTitle, { color: theme.textPrimary }]}>
            {rangeTitle}
          </Text>
          <View style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}>
            <ChevronDown size={16} color={theme.textSecondary} strokeWidth={2.4} />
          </View>
        </Pressable>

        <View style={styles.navActions}>
          {showJumpToday && (
            <Pressable
              onPress={handleJumpToday}
              style={[styles.todayPill, { backgroundColor: theme.brandLight }]}
            >
              <Text style={[styles.todayPillText, { color: theme.brand }]}>
                {dict.jumpToday}
              </Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => handleShift(-1)}
            style={[
              styles.arrowBtn,
              { backgroundColor: theme.surfaceSubtle },
              theme.isGlass && { borderWidth: 1, borderColor: theme.glassBorder },
            ]}
          >
            <ChevronLeft size={15} color={theme.textSecondary} strokeWidth={2.4} />
          </Pressable>
          <Pressable
            onPress={() => handleShift(1)}
            style={[
              styles.arrowBtn,
              { backgroundColor: theme.surfaceSubtle },
              theme.isGlass && { borderWidth: 1, borderColor: theme.glassBorder },
            ]}
          >
            <ChevronRight size={15} color={theme.textSecondary} strokeWidth={2.4} />
          </Pressable>
        </View>
      </View>

      {expanded ? (
        renderMonthGrid()
      ) : (
        <View style={styles.weekRow}>
          {Array.from({ length: 7 }).map((_, i) => {
            const d = addDays(weekAnchor, i);
            const key = toDateKey(d);
            const isSelected = key === selectedDateKey;
            const isTodayCell = key === todayKey;
            return (
              <Pressable
                key={key}
                onPress={() => handleSelectDay(key)}
                style={styles.dayCol}
              >
                <Text
                  style={[
                    styles.weekdayLabel,
                    { color: isSelected ? theme.brand : theme.textSecondary },
                  ]}
                >
                  {weekdayLabels[i]}
                </Text>
                <View
                  style={[
                    styles.weekCircle,
                    {
                      backgroundColor: isSelected ? theme.brand : theme.card,
                    },
                    !isSelected && getGlassCardStyle(theme),
                    !isSelected &&
                      isTodayCell && {
                        borderWidth: 1.5,
                        borderColor: theme.brand,
                      },
                    !theme.isDark && !theme.isGlass && styles.circleShadow,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNum,
                      { color: isSelected ? '#FFFFFF' : theme.textPrimary },
                    ]}
                  >
                    {d.getDate()}
                  </Text>
                </View>
                {renderDots(key)}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  rangeTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rangeTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    textTransform: 'capitalize',
  },
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  todayPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  todayPillText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
  },
  arrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  weekdayLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  weekCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 6,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  monthCard: {
    borderRadius: RADII.card,
    padding: 14,
    gap: 6,
  },
  monthWeekday: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FONTS.bold,
    fontSize: 10,
    marginBottom: 4,
  },
  cardShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  circleShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
});

import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { FONTS, ThemePalette } from '../theme/tokens';
import { addDays, getToday, getWeekdayLabels, toDateKey } from '../utils/dates';
import { DayStats, Language } from '../types/habit';

interface ConnectedStreakStripProps {
  getDayStats: (dateKey: string) => DayStats;
  language: Language;
  theme: ThemePalette;
  dotAnims?: Animated.Value[];
}

export const ConnectedStreakStrip: React.FC<ConnectedStreakStripProps> = ({
  getDayStats,
  language,
  theme,
  dotAnims,
}) => {
  const today = getToday();
  const weekdayShort = getWeekdayLabels(language);
  const activeOrange = '#FF7A1A';
  const hollowBorder = theme.isDark ? '#44403C' : '#D6D3D1';

  const days = Array.from({ length: 7 }).map((_, idx) => {
    const offset = 6 - idx;
    const d = addDays(today, -offset);
    const key = toDateKey(d);
    const st = getDayStats(key);
    const active = st.pct >= 60;
    const label = weekdayShort[(d.getDay() + 6) % 7].toUpperCase();
    return { key, label, active, isToday: offset === 0 };
  });

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.isDark ? theme.surfaceSubtle : '#FFFFFF',
          borderColor: theme.lineMuted,
        },
      ]}
    >
      <View style={styles.row}>
        {days.map((day, idx) => {
          const nextActive = idx < 6 && days[idx + 1].active;
          const linkFilled = day.active && nextActive;
          const anim = dotAnims?.[idx];

          return (
            <View key={day.key} style={styles.col}>
              <Text
                style={[
                  styles.dayLabel,
                  {
                    color: day.isToday ? activeOrange : theme.textSecondary,
                    fontFamily: day.isToday ? FONTS.bold : FONTS.semiBold,
                  },
                ]}
              >
                {day.label}
              </Text>

              <View style={styles.dotSlot}>
                {idx < 6 && (
                  <View
                    pointerEvents="none"
                    style={[
                      styles.connectorLine,
                      {
                        backgroundColor: linkFilled ? activeOrange : hollowBorder,
                        opacity: linkFilled ? 1 : 0.45,
                      },
                    ]}
                  />
                )}

                <Animated.View
                  style={[
                    styles.dot,
                    {
                      backgroundColor: day.active
                        ? activeOrange
                        : theme.isDark
                        ? theme.card
                        : '#FFFFFF',
                      borderColor: day.active ? activeOrange : hollowBorder,
                      borderWidth: day.active ? 0 : 2,
                    },
                    anim
                      ? { opacity: anim, transform: [{ scale: anim }] }
                      : undefined,
                  ]}
                >
                  {day.active && <Check size={14} color="#FFFFFF" strokeWidth={3.2} />}
                </Animated.View>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  col: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  dayLabel: {
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  dotSlot: {
    width: '100%',
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  connectorLine: {
    position: 'absolute',
    left: '50%',
    right: '-50%',
    height: 2.5,
    top: '50%',
    marginTop: -1.25,
    zIndex: 0,
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
});

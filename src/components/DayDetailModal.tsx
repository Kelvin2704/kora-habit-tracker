import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import { FONTS, getBlurBackdropStyle, RADII } from '../theme/tokens';
import { getDict, getTimeOfDayLabel } from '../i18n/translations';
import { formatLongDate, getTodayKey, parseDateKey } from '../utils/dates';

interface DayDetailModalProps {
  dateKey: string | null;
  onClose: () => void;
  onOpenInToday: (dateKey: string) => void;
}

export const DayDetailModal: React.FC<DayDetailModalProps> = ({
  dateKey,
  onClose,
  onOpenInToday,
}) => {
  const {
    state,
    theme,
    getDayStats,
    getScheduledHabitsForDate,
    getLog,
    isHabitCompleted,
  } = useKora();

  if (!dateKey) return null;

  const lang = state.settings.language;
  const dict = getDict(lang);
  const dateObj = parseDateKey(dateKey);
  const dateTitle = formatLongDate(dateObj, lang);
  const stats = getDayStats(dateKey);
  const scheduled = getScheduledHabitsForDate(dateKey);

  return (
    <Modal visible={!!dateKey} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, getBlurBackdropStyle(theme.isDark)]} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: theme.surfaceHover }]} />

          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.kicker, { color: theme.brand }]}>
                {(dateKey === getTodayKey() ? dict.todayBadge : dict.historyBadge).toUpperCase()}
              </Text>
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                {dateTitle}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.surfaceSubtle }]}
            >
              <X size={18} color={theme.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </View>

          {/* Clean inline metrics */}
          <View style={[styles.metricsBar, { borderColor: theme.surfaceSubtle }]}>
            <View style={styles.metricCol}>
              <Text style={[styles.metricVal, { color: theme.brand }]}>
                {stats.pct}%
              </Text>
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                {dict.completionRate}
              </Text>
            </View>
            <View style={[styles.metricDiv, { backgroundColor: theme.surfaceSubtle }]} />
            <View style={styles.metricCol}>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]}>
                {stats.completed}/{stats.activeTotal}
              </Text>
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                {dict.dayCompleted}
              </Text>
            </View>
            <View style={[styles.metricDiv, { backgroundColor: theme.surfaceSubtle }]} />
            <View style={styles.metricCol}>
              <Text style={[styles.metricVal, { color: theme.amber }]}>
                {stats.skipped}
              </Text>
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                {dict.restDay}
              </Text>
            </View>
          </View>

          <ScrollView style={styles.listScroll} showsVerticalScrollIndicator={false}>
            {scheduled.length === 0 ? (
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {dict.noHabits}
              </Text>
            ) : (
              scheduled.map((h) => {
                const log = getLog(dateKey, h.id);
                const done = isHabitCompleted(h, log);
                let statusText: string = dict.dayMissed;
                let statusColor = theme.textSecondary;
                let dotColor = theme.lineMuted;

                if (log.skipped) {
                  statusText = dict.restDay;
                  statusColor = theme.amber;
                  dotColor = theme.amber;
                } else if (done) {
                  statusText =
                    log.slotGoal !== undefined
                      ? dict.dailySlotProgress(log.value, log.slotGoal, h.type === 'counter' ? h.unit : undefined)
                      : h.type === 'counter'
                      ? `${log.value}/${h.target} ${h.unit}`
                      : dict.dayDoneShort;
                  statusColor = theme.mint;
                  dotColor = theme.mint;
                } else if (log.value > 0) {
                  statusText = log.slotGoal !== undefined
                    ? dict.dailySlotProgress(log.value, log.slotGoal, h.type === 'counter' ? h.unit : undefined)
                    : `${log.value}/${h.target} ${h.unit}`;
                  statusColor = theme.brand;
                  dotColor = theme.brand;
                }

                return (
                  <View
                    key={h.id}
                    style={[
                      styles.habitRow,
                      { borderBottomColor: theme.surfaceSubtle },
                    ]}
                  >
                    <View style={styles.habitRowLeft}>
                      <View
                        style={[styles.dot, { backgroundColor: dotColor }]}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          numberOfLines={1}
                          style={[styles.habitName, { color: theme.textPrimary }]}
                        >
                          {h.name}
                        </Text>
                        <Text
                          style={[styles.habitSub, { color: theme.textSecondary }]}
                        >
                          {getTimeOfDayLabel(lang, h.timeOfDay)}
                          {h.timeOfDay === 'Anytime' ? '' : ` · ${h.time || '08:00'}`}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.statusText, { color: statusColor }]}>
                      {statusText}
                    </Text>
                  </View>
                );
              })
            )}
          </ScrollView>

          <View style={[styles.stickyFooter, { borderTopColor: theme.lineMuted }]}>
            <Pressable
              onPress={() => {
                onClose();
                onOpenInToday(dateKey);
              }}
            >
              <LinearGradient
                colors={theme.brandGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.ctaBtn}
              >
                <Text style={styles.ctaText}>{dict.openInToday}</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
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
    maxHeight: '85%',
    flexShrink: 1,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  kicker: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 19,
    textTransform: 'capitalize',
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginBottom: 14,
  },
  metricCol: {
    alignItems: 'center',
  },
  metricVal: {
    fontFamily: FONTS.bold,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    marginTop: 2,
  },
  metricDiv: {
    width: 1,
    height: 28,
  },
  listScroll: {
    maxHeight: 280,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    gap: 12,
  },
  habitRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  habitName: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  habitSub: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    marginTop: 1,
  },
  statusText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  emptyText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 20,
  },
  ctaBtn: {
    borderRadius: RADII.input,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  stickyFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingBottom: 20,
    marginTop: 8,
  },
});

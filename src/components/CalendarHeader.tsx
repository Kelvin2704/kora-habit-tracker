import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getBlurBackdropStyle,
  getGlassCardStyle,
  getOutlinedBrandStyle,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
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

const MINI_RING_SIZE = 18;
const MINI_RING_RADIUS = 6.5;
const MINI_RING_CIRC = 2 * Math.PI * MINI_RING_RADIUS;

export const CalendarHeader: React.FC = React.memo(() => {
  const {
    state,
    theme,
    selectedDateKey,
    setSelectedDateKey,
    getScheduledHabitsForDate,
    getDayStats,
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
  const [monthModalOpen, setMonthModalOpen] = useState(false);
  const [pagerWidth, setPagerWidth] = useState(0);
  const [monthPagerWidth, setMonthPagerWidth] = useState(0);

  const pagerRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const monthPagerRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const monthSettleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const weekProgrammaticRef = useRef(false);
  const monthProgrammaticRef = useRef(false);
  const weekdayLabels = getWeekdayLabels(lang);

  useEffect(() => {
    const d = parseDateKey(selectedDateKey);
    setWeekAnchor(getMondayOfWeek(d));
    setMonthCursor(new Date(d.getFullYear(), d.getMonth(), 1));
  }, [selectedDateKey]);

  useEffect(() => {
    if (pagerWidth <= 0) return;
    weekProgrammaticRef.current = true;
    const raf = requestAnimationFrame(() => {
      pagerRef.current?.scrollTo({ x: pagerWidth, animated: false });
      setTimeout(() => {
        weekProgrammaticRef.current = false;
      }, 60);
    });
    return () => cancelAnimationFrame(raf);
  }, [weekAnchor, pagerWidth]);

  useEffect(() => {
    if (!monthModalOpen || monthPagerWidth <= 0) return;
    monthProgrammaticRef.current = true;
    const raf = requestAnimationFrame(() => {
      monthPagerRef.current?.scrollTo({ x: monthPagerWidth, animated: false });
      setTimeout(() => {
        monthProgrammaticRef.current = false;
      }, 60);
    });
    return () => cancelAnimationFrame(raf);
  }, [monthCursor, monthModalOpen, monthPagerWidth]);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      if (monthSettleTimerRef.current) clearTimeout(monthSettleTimerRef.current);
    };
  }, []);

  const handleSelectDay = (key: string, closeModal = false) => {
    setSelectedDateKey(key);
    const d = parseDateKey(key);
    setWeekAnchor(getMondayOfWeek(d));
    setMonthCursor(new Date(d.getFullYear(), d.getMonth(), 1));
    if (closeModal) setMonthModalOpen(false);
  };

  const shiftWeek = (dir: number) => {
    const next = addDays(weekAnchor, dir * 7);
    if (pagerWidth > 0 && pagerRef.current) {
      weekProgrammaticRef.current = true;
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      pagerRef.current.scrollTo({
        x: dir > 0 ? pagerWidth * 2 : 0,
        animated: true,
      });
      settleTimerRef.current = setTimeout(() => {
        setWeekAnchor(next);
        setMonthCursor(new Date(next.getFullYear(), next.getMonth(), 1));
      }, 340);
    } else {
      setWeekAnchor(next);
      setMonthCursor(new Date(next.getFullYear(), next.getMonth(), 1));
    }
  };

  const shiftMonth = (dir: number) => {
    const nextMonth = new Date(
      monthCursor.getFullYear(),
      monthCursor.getMonth() + dir,
      1
    );
    if (monthPagerWidth > 0 && monthPagerRef.current) {
      monthProgrammaticRef.current = true;
      if (monthSettleTimerRef.current) clearTimeout(monthSettleTimerRef.current);
      monthPagerRef.current.scrollTo({
        x: dir > 0 ? monthPagerWidth * 2 : 0,
        animated: true,
      });
      monthSettleTimerRef.current = setTimeout(() => {
        setMonthCursor(nextMonth);
      }, 340);
    } else {
      setMonthCursor(nextMonth);
    }
  };

  const handleJumpToday = () => {
    handleSelectDay(todayKey);
  };

  const handlePagerLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== pagerWidth) {
      setPagerWidth(w);
    }
  };

  const handleMonthPagerLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== monthPagerWidth) {
      setMonthPagerWidth(w);
    }
  };

  const commitPageOffset = (offsetX: number) => {
    if (pagerWidth <= 0) return;
    const page = Math.round(offsetX / pagerWidth);
    if (page === 0) {
      const prev = addDays(weekAnchor, -7);
      setWeekAnchor(prev);
      setMonthCursor(new Date(prev.getFullYear(), prev.getMonth(), 1));
    } else if (page === 2) {
      const next = addDays(weekAnchor, 7);
      setWeekAnchor(next);
      setMonthCursor(new Date(next.getFullYear(), next.getMonth(), 1));
    }
  };

  const commitMonthPageOffset = (offsetX: number) => {
    if (monthPagerWidth <= 0) return;
    const page = Math.round(offsetX / monthPagerWidth);
    if (page === 0) {
      setMonthCursor(
        new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1)
      );
    } else if (page === 2) {
      setMonthCursor(
        new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1)
      );
    }
  };

  const handlePagerScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (Platform.OS !== 'web' || pagerWidth <= 0 || weekProgrammaticRef.current) return;
    const x = e.nativeEvent.contentOffset.x;
    if (Math.abs(x - pagerWidth) < pagerWidth * 0.35) return;
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(() => {
      if (!weekProgrammaticRef.current) commitPageOffset(x);
    }, 120);
  };

  const handleMonthPagerScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (Platform.OS !== 'web' || monthPagerWidth <= 0 || monthProgrammaticRef.current) return;
    const x = e.nativeEvent.contentOffset.x;
    if (Math.abs(x - monthPagerWidth) < monthPagerWidth * 0.35) return;
    if (monthSettleTimerRef.current) clearTimeout(monthSettleTimerRef.current);
    monthSettleTimerRef.current = setTimeout(() => {
      if (!monthProgrammaticRef.current) commitMonthPageOffset(x);
    }, 120);
  };

  const showJumpToday =
    selectedDateKey !== todayKey ||
    toDateKey(weekAnchor) !== toDateKey(getMondayOfWeek(today));

  const showMonthJumpToday =
    selectedDateKey !== todayKey ||
    monthCursor.getFullYear() !== today.getFullYear() ||
    monthCursor.getMonth() !== today.getMonth();

  const rangeTitle = formatRangeLabel(weekAnchor, lang);
  const weekAnchors = [addDays(weekAnchor, -7), weekAnchor, addDays(weekAnchor, 7)];
  const monthAnchors = [
    new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1),
    monthCursor,
    new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1),
  ];

  const renderDayRing = (dateKey: string) => {
    const scheduled = getScheduledHabitsForDate(dateKey);
    if (scheduled.length === 0) return <View style={styles.ringSpacer} />;

    const future = isFutureDate(dateKey);
    if (future) {
      return (
        <View style={[styles.ringSpacer, { opacity: 0.45 }]}>
          <Svg width={MINI_RING_SIZE} height={MINI_RING_SIZE} viewBox="0 0 18 18">
            <Circle
              cx={9}
              cy={9}
              r={MINI_RING_RADIUS}
              fill="none"
              stroke={theme.lineMuted}
              strokeWidth={2.2}
            />
          </Svg>
        </View>
      );
    }

    const stats = getDayStats(dateKey);
    const allSkipped = stats.skipped > 0 && stats.activeTotal === 0;
    const pct = allSkipped ? 100 : stats.pct;
    const strokeColor = allSkipped
      ? theme.amber
      : pct === 100
      ? '#22C55E'
      : '#10B981';
    const dashOffset = MINI_RING_CIRC - (pct / 100) * MINI_RING_CIRC;

    return (
      <View style={styles.ringSpacer}>
        <Svg width={MINI_RING_SIZE} height={MINI_RING_SIZE} viewBox="0 0 18 18">
          <Circle
            cx={9}
            cy={9}
            r={MINI_RING_RADIUS}
            fill="none"
            stroke={theme.surfaceHover}
            strokeWidth={2.4}
          />
          {pct > 0 && (
            <Circle
              cx={9}
              cy={9}
              r={MINI_RING_RADIUS}
              fill="none"
              stroke={strokeColor}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeDasharray={`${MINI_RING_CIRC}`}
              strokeDashoffset={dashOffset}
              rotation={-90}
              origin="9, 9"
            />
          )}
        </Svg>
      </View>
    );
  };

  const renderWeekStrip = (anchor: Date, widthStyle?: { width: number }) => (
    <View
      key={toDateKey(anchor)}
      style={[
        styles.weekRow,
        widthStyle,
        Platform.OS === 'web' && ({ scrollSnapAlign: 'start' } as object),
      ]}
    >
      {Array.from({ length: 7 }).map((_, i) => {
        const d = addDays(anchor, i);
        const key = toDateKey(d);
        const isSelected = key === selectedDateKey;
        const isTodayCell = key === todayKey;
        return (
          <Pressable
            key={key}
            onPress={() => handleSelectDay(key)}
            style={({ pressed }) => [
              styles.dayCol,
              WEB_EASE_TRANSITION,
              { opacity: pressed ? 0.78 : 1 },
            ]}
          >
            <View
              style={[
                styles.dayCapsule,
                WEB_EASE_TRANSITION,
                {
                  backgroundColor: isSelected
                    ? theme.ink
                    : theme.isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(255, 255, 255, 0.68)',
                },
                !isSelected && !theme.isDark && styles.circleShadow,
              ]}
            >
              <Text
                style={[
                  styles.weekdayLabel,
                  {
                    color: isSelected
                      ? theme.isDark
                        ? '#1C1917'
                        : 'rgba(255, 255, 255, 0.78)'
                      : isTodayCell
                      ? theme.brand
                      : theme.textSecondary,
                  },
                ]}
              >
                {weekdayLabels[i]}
              </Text>
              <Text
                style={[
                  styles.dayNum,
                  {
                    color: isSelected
                      ? theme.isDark
                        ? '#1C1917'
                        : '#FFFFFF'
                      : isTodayCell
                      ? theme.brand
                      : theme.textPrimary,
                  },
                ]}
              >
                {d.getDate()}
              </Text>
            </View>
            {renderDayRing(key)}
          </Pressable>
        );
      })}
    </View>
  );

  const renderMonthGridPage = (cursor: Date, widthStyle?: { width: number }) => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    // Keep consistent 6-row height across months so horizontal paging never jumps
    while (cells.length < 42) cells.push(null);

    const rows: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }

    return (
      <View
        key={`${year}-${month}`}
        style={[
          styles.monthGridPage,
          widthStyle,
          Platform.OS === 'web' && ({ scrollSnapAlign: 'start' } as object),
        ]}
      >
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
                  onPress={() => handleSelectDay(key, true)}
                  style={({ pressed }) => [
                    styles.dayCol,
                    WEB_EASE_TRANSITION,
                    { opacity: pressed ? 0.75 : 1 },
                  ]}
                >
                  <View
                    style={[
                      styles.monthCircle,
                      WEB_EASE_TRANSITION,
                      isSelected && { backgroundColor: theme.ink },
                      !isSelected &&
                        isTodayCell && {
                          backgroundColor: theme.brandLight,
                        },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNum,
                        {
                          fontSize: 13,
                          color: isSelected
                            ? theme.isDark
                              ? '#1C1917'
                              : '#FFFFFF'
                            : isTodayCell
                            ? theme.brand
                            : theme.textPrimary,
                        },
                      ]}
                    >
                      {day}
                    </Text>
                  </View>
                  {renderDayRing(key)}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  const renderMonthSheet = () => (
    <Modal
      visible={monthModalOpen}
      transparent
      animationType="slide"
      onRequestClose={() => setMonthModalOpen(false)}
    >
      <Pressable
        style={[styles.sheetBackdrop, getBlurBackdropStyle(theme.isDark)]}
        onPress={() => setMonthModalOpen(false)}
      >
        <Pressable
          style={[styles.monthSheet, { backgroundColor: theme.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: theme.surfaceHover }]} />

          <View style={styles.sheetHeaderRow}>
            {/* Left: Month Title + Navigation Arrows */}
            <View style={styles.monthNavCluster}>
              <Pressable
                onPress={() => shiftMonth(-1)}
                style={({ pressed }) => [
                  styles.arrowBtn,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <ChevronLeft size={15} color={theme.textSecondary} strokeWidth={2.4} />
              </Pressable>
              <Text style={[styles.monthSheetTitle, { color: theme.textPrimary }]}>
                {formatMonthYear(monthCursor, lang)}
              </Text>
              <Pressable
                onPress={() => shiftMonth(1)}
                style={({ pressed }) => [
                  styles.arrowBtn,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <ChevronRight size={15} color={theme.textSecondary} strokeWidth={2.4} />
              </Pressable>
            </View>

            {/* Right: Jump Today + Separated Close Button */}
            <View style={styles.sheetCloseCluster}>
              {showMonthJumpToday && (
                <Pressable
                  onPress={() => handleSelectDay(todayKey, true)}
                  style={({ pressed }) => [
                    BADGE_XS,
                    WEB_EASE_TRANSITION,
                    getOutlinedBrandStyle(theme),
                    { opacity: pressed ? 0.78 : 1 },
                  ]}
                >
                  <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                    {dict.jumpToday}
                  </Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => setMonthModalOpen(false)}
                style={({ pressed }) => [
                  styles.closeBtn,
                  WEB_EASE_TRANSITION,
                  { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <X size={16} color={theme.textSecondary} strokeWidth={2.4} />
              </Pressable>
            </View>
          </View>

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

          <View onLayout={handleMonthPagerLayout}>
            {monthPagerWidth > 0 ? (
              <ScrollView
                ref={monthPagerRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                scrollEventThrottle={16}
                onScroll={handleMonthPagerScroll}
                onMomentumScrollEnd={(e) => {
                  if (monthProgrammaticRef.current) return;
                  if (monthSettleTimerRef.current) {
                    clearTimeout(monthSettleTimerRef.current);
                  }
                  commitMonthPageOffset(e.nativeEvent.contentOffset.x);
                }}
                style={
                  Platform.OS === 'web'
                    ? ({ scrollSnapType: 'x mandatory' } as object)
                    : undefined
                }
              >
                {monthAnchors.map((cursor) =>
                  renderMonthGridPage(cursor, { width: monthPagerWidth })
                )}
              </ScrollView>
            ) : (
              renderMonthGridPage(monthCursor)
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );

  return (
    <View>
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => setMonthModalOpen(true)}
          style={({ pressed }) => [
            styles.rangeTrigger,
            WEB_EASE_TRANSITION,
            { opacity: pressed ? 0.75 : 1 },
          ]}
        >
          <Text style={[styles.rangeTitle, { color: theme.textPrimary }]}>
            {rangeTitle}
          </Text>
          <ChevronDown size={16} color={theme.textSecondary} strokeWidth={2.4} />
        </Pressable>

        <View style={styles.navActions}>
          {showJumpToday && (
            <Pressable
              onPress={handleJumpToday}
              style={({ pressed }) => [
                BADGE_XS,
                WEB_EASE_TRANSITION,
                {
                  backgroundColor: theme.isDark
                    ? 'rgba(255, 255, 255, 0.14)'
                    : 'rgba(255, 255, 255, 0.88)',
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                {dict.jumpToday}
              </Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => shiftWeek(-1)}
            style={({ pressed }) => [
              styles.arrowBtn,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              {
                backgroundColor: theme.isDark
                  ? 'rgba(255, 255, 255, 0.12)'
                  : 'rgba(255, 255, 255, 0.76)',
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <ChevronLeft size={15} color={theme.ink} strokeWidth={2.4} />
          </Pressable>
          <Pressable
            onPress={() => shiftWeek(1)}
            style={({ pressed }) => [
              styles.arrowBtn,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              {
                backgroundColor: theme.isDark
                  ? 'rgba(255, 255, 255, 0.12)'
                  : 'rgba(255, 255, 255, 0.76)',
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <ChevronRight size={15} color={theme.ink} strokeWidth={2.4} />
          </Pressable>
        </View>
      </View>

      <View onLayout={handlePagerLayout}>
        {pagerWidth > 0 ? (
          <ScrollView
            ref={pagerRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={handlePagerScroll}
            onMomentumScrollEnd={(e) => {
              if (weekProgrammaticRef.current) return;
              if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
              commitPageOffset(e.nativeEvent.contentOffset.x);
            }}
            style={
              Platform.OS === 'web'
                ? ({ scrollSnapType: 'x mandatory' } as object)
                : undefined
            }
          >
            {weekAnchors.map((anchor) =>
              renderWeekStrip(anchor, { width: pagerWidth })
            )}
          </ScrollView>
        ) : (
          renderWeekStrip(weekAnchor)
        )}
      </View>

      {renderMonthSheet()}
    </View>
  );
});

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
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
  arrowBtn: {
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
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
    gap: 5,
    paddingVertical: 2,
  },
  dayCapsule: {
    width: 40,
    paddingVertical: 6,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  weekdayLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 10.5,
    letterSpacing: 0.3,
  },
  weekCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  ringSpacer: {
    width: MINI_RING_SIZE,
    height: MINI_RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  monthSheet: {
    width: '100%',
    maxWidth: 440,
    borderTopLeftRadius: RADII.sheet,
    borderTopRightRadius: RADII.sheet,
    padding: 16,
    paddingBottom: 24,
    gap: 8,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 4,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 4,
  },
  monthNavCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sheetCloseCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthSheetTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    minWidth: 92,
    textAlign: 'center',
  },
  monthGridPage: {
    gap: 4,
  },
  monthWeekday: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FONTS.bold,
    fontSize: 10,
    marginBottom: 2,
  },
  circleShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
});

import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Flame,
  Share2,
  Shield,
  Sparkles,
  X,
} from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getBlurBackdropStyle,
  getPastel,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { addDays, getToday, getWeekdayLabels, toDateKey } from '../utils/dates';
import { isHabitLogComplete } from '../utils/schedule';
import { computeKoraMilestones } from '../utils/milestones';
import { triggerWebBlobDownload } from '../utils/podExport';
import { HabitIcon } from './HabitIcon';
import { HexBadgeGraphic } from './CelebrationGraphics';

interface WeeklyStoryModalProps {
  visible: boolean;
  onClose: () => void;
}

const SLIDE_GRADIENTS: readonly [string, string, string][] = [
  ['#FF8A2B', '#FF6200', '#E11D48'],
  ['#0EA5E9', '#2563EB', '#4F46E5'],
  ['#10B981', '#059669', '#0F766E'],
];

async function renderStoryPngCard(params: {
  title: string;
  userName: string;
  avgPct: number;
  checkins: number;
  focusMins: number;
  topHabitName: string;
  streak: number;
  unlockedCount: number;
  totalBadges: number;
  message: string;
}): Promise<Blob | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 900, 1200);
  grad.addColorStop(0, '#FF8A2B');
  grad.addColorStop(0.55, '#EA580C');
  grad.addColorStop(1, '#BE123C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 900, 1200);

  // Subtle decorative glow circles
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.arc(760, 160, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(140, 1020, 220, 0, Math.PI * 2);
  ctx.fill();

  // Header brand
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('kora · weekly story', 72, 96);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px system-ui, sans-serif';
  ctx.fillText(params.title, 72, 180);

  // Big metric box
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(72, 240, 756, 260, 36);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 112px system-ui, sans-serif';
  ctx.fillText(`${params.avgPct}%`, 112, 385);

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '600 30px system-ui, sans-serif';
  ctx.fillText(
    `${params.checkins} check-ins  ·  ${params.focusMins} mins  ·  🔥 ${params.streak}d`,
    112,
    452
  );

  // Highlight rows
  const cards = [
    { label: 'Top Habit', value: params.topHabitName || '—' },
    {
      label: 'Badges Unlocked',
      value: `${params.unlockedCount} / ${params.totalBadges}`,
    },
  ];
  cards.forEach((c, i) => {
    const y = 540 + i * 165;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.roundRect(72, y, 756, 136, 28);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(c.label, 110, y + 52);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 38px system-ui, sans-serif';
    ctx.fillText(c.value.slice(0, 28), 110, y + 104);
  });

  // Footer message
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '500 28px system-ui, sans-serif';
  ctx.fillText(params.message.slice(0, 56), 72, 980);
  if (params.userName.trim()) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '600 26px system-ui, sans-serif';
    ctx.fillText(`— ${params.userName.trim()} on Kora`, 72, 1080);
  }

  return await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export const WeeklyStoryModal: React.FC<WeeklyStoryModalProps> = ({
  visible,
  onClose,
}) => {
  const {
    state,
    theme,
    activeHabits,
    myPods,
    streakShields,
    getDayStats,
    getOverallStreak,
    getHabitBestStreak,
    showToast,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const weekdayLabels = getWeekdayLabels(lang);
  const [slideIdx, setSlideIdx] = useState(0);
  const [exporting, setExporting] = useState(false);

  const summary = useMemo(() => {
    const today = getToday();
    const earliest = state.profile.createdAt || toDateKey(today);
    let pctSum = 0;
    let countedDays = 0;
    let checkins = 0;
    let focusMins = 0;

    const perHabitCount: Record<string, number> = {};
    const days: { key: string; label: string; pct: number }[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = addDays(today, -i);
      const key = toDateKey(d);
      const wIdx = (d.getDay() + 6) % 7;
      const lbl = weekdayLabels[wIdx] || '';
      const st = getDayStats(key);
      if (key >= earliest && st.total > 0) {
        pctSum += st.pct;
        countedDays++;
      }
      checkins += st.completed;

      const dayLogs = state.logs[key] ?? {};
      activeHabits.forEach((h) => {
        const log = dayLogs[h.id];
        if (log && isHabitLogComplete(h, log)) {
          perHabitCount[h.id] = (perHabitCount[h.id] ?? 0) + 1;
          focusMins += log.liteCompleted ? 2 : h.duration || 10;
        }
      });

      days.push({
        key,
        label: lang === 'vi' ? lbl : lbl.slice(0, 3),
        pct: st.pct,
      });
    }

    const avgPct = countedDays > 0 ? Math.round(pctSum / countedDays) : 0;
    const topEntry = Object.entries(perHabitCount).sort((a, b) => b[1] - a[1])[0];
    const topHabit = topEntry
      ? activeHabits.find((h) => h.id === topEntry[0])
      : activeHabits[0];
    const topHabitCount = topEntry ? topEntry[1] : 0;

    const streak = getOverallStreak();
    const milestones = computeKoraMilestones({
      habits: state.habits,
      logs: state.logs,
      overallStreak: streak,
      podCount: myPods.length,
      getDayStats,
      getHabitBestStreak,
      dict,
      unlockedMilestones: state.unlockedMilestones,
      shieldUsedCount: streakShields.protectedDates.length,
      reflectionCount: Object.keys(state.dailyReflections ?? {}).length,
    });
    const unlockedBadges = milestones.filter((m) => m.unlocked);

    return {
      avgPct,
      checkins,
      focusMins,
      days,
      topHabit,
      topHabitCount,
      streak,
      unlockedBadges,
      totalBadges: milestones.length,
    };
  }, [
    state.profile.createdAt,
    state.logs,
    state.habits,
    state.unlockedMilestones,
    activeHabits,
    myPods.length,
    weekdayLabels,
    lang,
    getDayStats,
    getOverallStreak,
    getHabitBestStreak,
    dict,
  ]);

  if (!visible) return null;

  const grad = SLIDE_GRADIENTS[slideIdx] ?? SLIDE_GRADIENTS[0];

  const handleDownload = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const blob = await renderStoryPngCard({
        title: dict.weeklyStoryTitle,
        userName: state.profile.name,
        avgPct: summary.avgPct,
        checkins: summary.checkins,
        focusMins: summary.focusMins,
        topHabitName: summary.topHabit?.name || 'Kora',
        streak: summary.streak,
        unlockedCount: summary.unlockedBadges.length,
        totalBadges: summary.totalBadges,
        message: dict.weeklyStorySlide3Msg(state.profile.name),
      });
      if (blob && triggerWebBlobDownload(blob, `kora-weekly-story-${toDateKey(getToday())}.png`)) {
        showToast(dict.weeklyStoryDownloaded);
      }
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    const shareText = `${dict.weeklyStoryTitle} · ${summary.avgPct}% (${summary.checkins} check-ins, ${summary.focusMins}m, 🔥 ${summary.streak}d)\n${dict.weeklyStorySlide3Msg(state.profile.name)}`;
    try {
      await Share.share({ message: shareText });
    } catch {
      // ignore cancel
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={[styles.backdrop, getBlurBackdropStyle(theme.isDark)]}
        onPress={onClose}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.storyShell, { backgroundColor: '#111827' }]}
        >
          <LinearGradient
            colors={grad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.storyCanvas}
          >
            {/* Top segmented story bars */}
            <View style={styles.progressBarsRow}>
              {[0, 1, 2].map((idx) => (
                <Pressable
                  key={idx}
                  onPress={() => setSlideIdx(idx)}
                  style={styles.progressBarHit}
                >
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: idx <= slideIdx ? '100%' : '0%',
                          opacity: idx === slideIdx ? 1 : 0.6,
                        },
                      ]}
                    />
                  </View>
                </Pressable>
              ))}
            </View>

            {/* Story Header */}
            <View style={styles.storyHeader}>
              <View>
                <Text style={styles.storyBrandKicker}>kora · story</Text>
                <Text style={styles.storyHeaderTitle}>{dict.weeklyStoryTitle}</Text>
              </View>
              <Pressable
                onPress={onClose}
                style={({ pressed }) => [
                  styles.closeBtn,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  { opacity: pressed ? 0.72 : 1 },
                ]}
              >
                <X size={18} color="#FFFFFF" strokeWidth={2.4} />
              </Pressable>
            </View>

            {/* Slide Content */}
            <View style={styles.slideStage}>
              {slideIdx === 0 && (
                <View style={styles.slideInner}>
                  <View style={[BADGE_XS, styles.slidePill]}>
                    <Sparkles size={12} color="#FFFFFF" strokeWidth={2.2} />
                    <Text style={[BADGE_XS_TEXT, { color: '#FFFFFF' }]}>
                      {dict.weeklyStorySlide1Title}
                    </Text>
                  </View>

                  <Text style={styles.heroPctText}>{summary.avgPct}%</Text>
                  <Text style={styles.heroLeadText}>
                    {dict.weeklyStorySlide1Lead(summary.avgPct, summary.checkins)}
                  </Text>

                  <View style={styles.storyBarsCard}>
                    {summary.days.map((d) => (
                      <View key={d.key} style={styles.storyDayCol}>
                        <View style={styles.storyBarTrack}>
                          <View
                            style={[
                              styles.storyBarFill,
                              { height: `${Math.max(12, d.pct)}%` },
                            ]}
                          />
                        </View>
                        <Text style={styles.storyDayLabel}>{d.label}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {slideIdx === 1 && (
                <View style={styles.slideInner}>
                  <View style={[BADGE_XS, styles.slidePill]}>
                    <Clock size={12} color="#FFFFFF" strokeWidth={2.2} />
                    <Text style={[BADGE_XS_TEXT, { color: '#FFFFFF' }]}>
                      {dict.weeklyStorySlide2Title}
                    </Text>
                  </View>

                  <View style={styles.minutesHeroBox}>
                    <Text style={styles.heroPctText}>{summary.focusMins}</Text>
                    <Text style={styles.heroLeadText}>
                      {dict.weeklyStorySlide2Minutes(summary.focusMins)}
                    </Text>
                  </View>

                  {summary.topHabit && (
                    <View style={styles.spotlightCard}>
                      <View
                        style={[
                          styles.spotlightIconBox,
                          {
                            backgroundColor: getPastel(summary.topHabit.color, false).bgStrong,
                          },
                        ]}
                      >
                        <HabitIcon
                          name={summary.topHabit.icon}
                          size={24}
                          color={getPastel(summary.topHabit.color, false).fg}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.spotlightKicker}>{dict.bestHabit}</Text>
                        <Text numberOfLines={1} style={styles.spotlightTitle}>
                          {summary.topHabit.name}
                        </Text>
                      </View>
                      <View style={[BADGE_XS, styles.slidePill]}>
                        <Text style={[BADGE_XS_TEXT, { color: '#FFFFFF' }]}>
                          {summary.topHabitCount}x
                        </Text>
                      </View>
                    </View>
                  )}

                  <View style={styles.miniMetricsRow}>
                    <View style={styles.miniMetricCard}>
                      <Flame size={16} color="#FDE047" strokeWidth={2.3} />
                      <Text style={styles.miniMetricVal}>{summary.streak}d</Text>
                    </View>
                    <View style={styles.miniMetricCard}>
                      <Shield size={16} color="#7DD3FC" strokeWidth={2.3} />
                      <Text style={styles.miniMetricVal}>
                        {streakShields.count}/{streakShields.maxCount}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              {slideIdx === 2 && (
                <View style={styles.slideInner}>
                  <View style={[BADGE_XS, styles.slidePill]}>
                    <Award size={12} color="#FFFFFF" strokeWidth={2.2} />
                    <Text style={[BADGE_XS_TEXT, { color: '#FFFFFF' }]}>
                      {dict.weeklyStorySlide3Title}
                    </Text>
                  </View>

                  <View style={styles.badgesShowcaseRow}>
                    {summary.unlockedBadges.slice(0, 3).map((b) => (
                      <View key={b.id} style={styles.storyBadgeItem}>
                        <HexBadgeGraphic
                          valueLabel={b.valueLabel}
                          unitLabel={b.unitLabel}
                          tone={b.tone}
                          unlocked
                          size={66}
                        />
                        <Text numberOfLines={2} style={styles.storyBadgeName}>
                          {b.title}
                        </Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.closingNoteCard}>
                    <Text style={styles.closingNoteText}>
                      {dict.weeklyStorySlide3Msg(state.profile.name)}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* Bottom Controls */}
            <View style={styles.footerControls}>
              <View style={styles.navArrowsRow}>
                <Pressable
                  disabled={slideIdx === 0}
                  onPress={() => setSlideIdx((p) => Math.max(0, p - 1))}
                  style={({ pressed }) => [
                    styles.arrowBtn,
                    { opacity: slideIdx === 0 ? 0.35 : pressed ? 0.72 : 1 },
                  ]}
                >
                  <ChevronLeft size={18} color="#FFFFFF" strokeWidth={2.3} />
                </Pressable>
                <Pressable
                  disabled={slideIdx === 2}
                  onPress={() => setSlideIdx((p) => Math.min(2, p + 1))}
                  style={({ pressed }) => [
                    styles.arrowBtn,
                    { opacity: slideIdx === 2 ? 0.35 : pressed ? 0.72 : 1 },
                  ]}
                >
                  <ChevronRight size={18} color="#FFFFFF" strokeWidth={2.3} />
                </Pressable>
              </View>

              <View style={styles.exportBtnsRow}>
                {Platform.OS === 'web' && (
                  <Pressable
                    onPress={handleDownload}
                    style={({ pressed }) => [
                      styles.footerPillBtn,
                      { opacity: pressed ? 0.8 : 1 },
                    ]}
                  >
                    <Download size={14} color="#FFFFFF" strokeWidth={2.3} />
                    <Text style={styles.footerPillText}>
                      {dict.weeklyStoryDownloadBtn}
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={handleShare}
                  style={({ pressed }) => [
                    styles.footerSolidBtn,
                    { opacity: pressed ? 0.84 : 1 },
                  ]}
                >
                  <Share2 size={14} color="#0F172A" strokeWidth={2.3} />
                  <Text style={styles.footerSolidText}>
                    {dict.weeklyStoryShareBtn}
                  </Text>
                </Pressable>
              </View>
            </View>
          </LinearGradient>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  storyShell: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 30,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.34,
    shadowRadius: 32,
    elevation: 16,
  },
  storyCanvas: {
    padding: 18,
    minHeight: 500,
    justifyContent: 'space-between',
    gap: 16,
  },
  progressBarsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  progressBarHit: {
    flex: 1,
    paddingVertical: 4,
  },
  progressTrack: {
    height: 3.5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  storyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  storyBrandKicker: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: 'rgba(255,255,255,0.78)',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  storyHeaderTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 20,
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideStage: {
    flex: 1,
    justifyContent: 'center',
  },
  slideInner: {
    gap: 14,
  },
  slidePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  heroPctText: {
    fontFamily: FONTS.extraBold,
    fontSize: 54,
    color: '#FFFFFF',
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  heroLeadText: {
    fontFamily: FONTS.medium,
    fontSize: 14.5,
    color: 'rgba(255,255,255,0.92)',
    lineHeight: 21,
  },
  storyBarsCard: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 20,
    padding: 14,
    height: 150,
    gap: 8,
  },
  storyDayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    height: '100%',
  },
  storyBarTrack: {
    flex: 1,
    width: '100%',
    maxWidth: 22,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  storyBarFill: {
    width: '100%',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  storyDayLabel: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    color: 'rgba(255,255,255,0.88)',
  },
  minutesHeroBox: {
    gap: 4,
  },
  spotlightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 20,
    padding: 12,
  },
  spotlightIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotlightKicker: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: 'rgba(255,255,255,0.78)',
  },
  spotlightTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  miniMetricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  miniMetricCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 16,
    paddingVertical: 12,
  },
  miniMetricVal: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  badgesShowcaseRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 8,
  },
  storyBadgeItem: {
    width: 92,
    alignItems: 'center',
    gap: 6,
  },
  storyBadgeName: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 15,
  },
  closingNoteCard: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 20,
    padding: 16,
  },
  closingNoteText: {
    fontFamily: FONTS.medium,
    fontSize: 14.5,
    color: '#FFFFFF',
    lineHeight: 22,
    textAlign: 'center',
  },
  footerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  navArrowsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  arrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportBtnsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  footerPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  footerPillText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  footerSolidBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    backgroundColor: '#FFFFFF',
  },
  footerSolidText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: '#0F172A',
  },
});

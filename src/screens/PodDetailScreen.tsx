import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileSpreadsheet,
  Flame,
  Globe,
  Lock,
  LogOut,
  Send,
  Share2,
  Trash2,
  X,
} from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getGlassCardStyle,
  getOutlinedBrandStyle,
  getPastel,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict, getTimeOfDayLabel } from '../i18n/translations';
import { addDays, getToday, getWeekdayLabels, parseDateKey, toDateKey } from '../utils/dates';
import {
  buildPodStatsCsv,
  buildPodSummaryText,
  PodStatsReportPayload,
  renderPodSummaryPngBlob,
  triggerWebBlobDownload,
} from '../utils/podExport';
import { FolderTabsSheet } from '../components/FolderTabsSheet';
import { HabitIcon } from '../components/HabitIcon';
import { KoraAvatar } from '../components/KoraArtwork';

type PodDetailTab = 'members' | 'stats';

interface PodDetailScreenProps {
  podId: string;
  backLabel?: string;
  onBack: () => void;
  onOpenHabitDetail: (habitId: string) => void;
}

const WEB_OUTLINE_NONE =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined;

export const PodDetailScreen: React.FC<PodDetailScreenProps> = ({
  podId,
  backLabel,
  onBack,
  onOpenHabitDetail,
}) => {
  const {
    state,
    theme,
    myPods,
    currentUserId,
    cheerPodMember,
    leavePod,
    deletePod,
    postPodNote,
    togglePodNoteCheer,
    showToast,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);
  const pod = myPods.find((p) => p.id === podId);

  const [noteDraft, setNoteDraft] = useState('');
  const [postingNote, setPostingNote] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingPod, setDeletingPod] = useState(false);
  const [detailTab, setDetailTab] = useState<PodDetailTab>('members');
  const [exportingPng, setExportingPng] = useState(false);

  const last7Keys = useMemo(() => {
    const today = getToday();
    const keys: string[] = [];
    for (let i = 6; i >= 0; i--) {
      keys.push(toDateKey(addDays(today, -i)));
    }
    return keys;
  }, []);

  if (!pod) {
    return (
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Pressable
          onPress={onBack}
          style={({ pressed }) => [
            styles.backBtn,
            WEB_EASE_TRANSITION,
            WEB_OUTLINE_NONE,
            { opacity: pressed ? 0.72 : 1 },
          ]}
        >
          <ChevronLeft size={16} color={theme.brand} strokeWidth={2.4} />
          <Text style={[styles.backText, { color: theme.brand }]}>
            {backLabel || dict.podsBackToDiscover}
          </Text>
        </Pressable>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card },
            !theme.isDark && !theme.isGlass && styles.softShadow,
            glassCard,
          ]}
        >
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            {dict.podsNotFoundError}
          </Text>
        </View>
      </ScrollView>
    );
  }

  const pastel = getPastel(pod.habitColor, theme.isDark);
  const todayDoneCount = pod.members.filter(
    (m) => m.todayStatus === 'done' || m.todayStatus === 'rest'
  ).length;
  const totalMembers = Math.max(1, pod.members.length);
  const todayPct = Math.round((todayDoneCount / totalMembers) * 100);

  // Pod Streak & 7-day Group Rhythm across last 7 days
  let podStreak = 0;
  for (let i = last7Keys.length - 1; i >= 0; i--) {
    const key = last7Keys[i];
    const doneForDay = pod.members.filter(
      (m) =>
        m.recentDays[key] === 'done' || m.recentDays[key] === 'rest'
    ).length;
    if (doneForDay >= Math.ceil(totalMembers / 2) && doneForDay > 0) {
      podStreak++;
    } else if (i < last7Keys.length - 1) {
      break;
    }
  }

  const totalSlots7d = totalMembers * last7Keys.length;
  const completedSlots7d = pod.members.reduce((sum, m) => {
    return (
      sum +
      last7Keys.filter(
        (k) => m.recentDays[k] === 'done' || m.recentDays[k] === 'rest'
      ).length
    );
  }, 0);
  const podWeeklyRate =
    totalSlots7d > 0 ? Math.round((completedSlots7d / totalSlots7d) * 100) : 0;

  // Challenge progress day index (1-based)
  const todayObj = getToday();
  const startObj = parseDateKey(pod.startDateKey || toDateKey(todayObj));
  const elapsedDays = Math.max(
    1,
    Math.floor((todayObj.getTime() - startObj.getTime()) / (24 * 60 * 60 * 1000)) + 1
  );
  const clampedDay =
    pod.challengeDays > 0 ? Math.min(pod.challengeDays, elapsedDays) : elapsedDays;

  const myMember = pod.members.find((m) => m.userId === currentUserId);
  const myLinkedHabit =
    state.habits.find((h) => h.id === myMember?.habitId) ||
    state.habits.find(
      (h) =>
        !h.archived &&
        ((pod.blueprintId && h.sourceBlueprintId === pod.blueprintId) ||
          h.name.trim().toLowerCase() === pod.habitName.trim().toLowerCase())
    );

  const handleCopyInvite = async () => {
    try {
      if (
        Platform.OS === 'web' &&
        typeof navigator !== 'undefined' &&
        navigator.clipboard
      ) {
        await navigator.clipboard.writeText(pod.inviteCode);
        showToast(dict.podsCodeCopied(pod.inviteCode));
      }
    } catch {
      // ignore clipboard error cleanly
    }
  };

  const handleLeave = async () => {
    await leavePod(pod.id);
    onBack();
  };

  const handleConfirmDelete = async () => {
    setDeletingPod(true);
    const ok = await deletePod(pod.id);
    setDeletingPod(false);
    if (ok) {
      setDeleteConfirmOpen(false);
      onBack();
    }
  };

  const handlePostNote = async () => {
    const clean = noteDraft.trim();
    if (!clean || postingNote) return;
    setPostingNote(true);
    const ok = await postPodNote(pod.id, clean);
    setPostingNote(false);
    if (ok) setNoteDraft('');
  };

  const isCreator = currentUserId === pod.creatorId;
  const memberNameById = new Map(pod.members.map((m) => [m.userId, m.displayName]));

  const weekdayLabels = getWeekdayLabels(lang);
  const weeklyBars = last7Keys.map((key, idx) => {
    const d = parseDateKey(key);
    const wIdx = (d.getDay() + 6) % 7;
    const rawLbl = weekdayLabels[wIdx] || '';
    const label = lang === 'vi' ? rawLbl : rawLbl.slice(0, 3);
    const doneCount = pod.members.filter(
      (m) => m.recentDays[key] === 'done' || m.recentDays[key] === 'rest'
    ).length;
    const pct = totalMembers > 0 ? Math.round((doneCount / totalMembers) * 100) : 0;
    return {
      key,
      label,
      doneCount,
      pct,
      isTodayBar: idx === last7Keys.length - 1,
    };
  });

  const bestBar = weeklyBars.reduce(
    (best, cur) => (cur.doneCount > best.doneCount ? cur : best),
    weeklyBars[0]
  );
  const avgDailyValue = (completedSlots7d / Math.max(1, last7Keys.length)).toFixed(1);

  const rankedMembers = pod.members
    .map((m) => {
      const doneDays7 = last7Keys.filter(
        (k) => m.recentDays[k] === 'done' || m.recentDays[k] === 'rest'
      ).length;
      const strictDone7 = last7Keys.filter(
        (k) => m.recentDays[k] === 'done'
      ).length;
      const rate7 = Math.round((doneDays7 / last7Keys.length) * 100);
      const todayWeight =
        m.todayStatus === 'done' ? 2 : m.todayStatus === 'rest' ? 1 : 0;
      const score =
        doneDays7 * 100 + m.currentStreak * 10 + todayWeight * 5 + strictDone7;
      return { member: m, doneDays7, strictDone7, rate7, score };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.member.displayName.localeCompare(b.member.displayName)
    )
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  const myRankEntry = rankedMembers.find((r) => r.member.userId === currentUserId);

  const todayDoneOnly = pod.members.filter((m) => m.todayStatus === 'done').length;
  const todayRestOnly = pod.members.filter((m) => m.todayStatus === 'rest').length;
  const todayPendingOnly = Math.max(0, totalMembers - todayDoneOnly - todayRestOnly);

  const reportPayload: PodStatsReportPayload = {
    pod,
    lang,
    todayDoneCount,
    totalMembers,
    todayPct,
    podStreak,
    podWeeklyRate,
    completedSlots7d,
    totalSlots7d,
    avgDailyValue,
    bestBar,
    weeklyBars,
    rankedMembers: rankedMembers.map(({ member, doneDays7, strictDone7, rate7, rank }) => ({
      member,
      doneDays7,
      strictDone7,
      rate7,
      rank,
    })),
    todayInteractions: pod.todayCheers.length + pod.notes.length,
  };

  const handleDownloadPng = async () => {
    if (exportingPng) return;
    setExportingPng(true);
    try {
      const rendered = await renderPodSummaryPngBlob(reportPayload);
      if (rendered && triggerWebBlobDownload(rendered.blob, rendered.filename)) {
        showToast(dict.podsDownloadedToast(rendered.filename));
      }
    } finally {
      setExportingPng(false);
    }
  };

  const handleDownloadCsv = () => {
    if (Platform.OS !== 'web' || typeof Blob === 'undefined') return;
    const { filename, csv } = buildPodStatsCsv(reportPayload);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    if (triggerWebBlobDownload(blob, filename)) {
      showToast(dict.podsDownloadedToast(filename));
    }
  };

  const handleShareReport = async () => {
    const summaryText = buildPodSummaryText(reportPayload);
    const shareTitle = pod.title || pod.habitName;
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
        const rendered = await renderPodSummaryPngBlob(reportPayload);
        if (rendered && typeof File !== 'undefined') {
          const file = new File([rendered.blob], rendered.filename, {
            type: 'image/png',
          });
          const navAny = navigator as Navigator & {
            canShare?: (data: ShareData) => boolean;
          };
          if (navAny.canShare?.({ files: [file] }) && navigator.share) {
            await navigator.share({
              files: [file],
              title: shareTitle,
              text: summaryText,
            });
            return;
          }
        }
        if (navigator.share) {
          await navigator.share({ title: shareTitle, text: summaryText });
          return;
        }
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(summaryText);
          showToast(dict.podsSharedCopiedToast);
        }
        return;
      }
      await Share.share({ message: summaryText, title: shareTitle });
    } catch {
      // ignore user-cancelled share dialog cleanly
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Standard Kora Back Header */}
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          accessibilityLabel={dict.podsBackToDiscover}
          style={({ pressed }) => [
            styles.backBtn,
            WEB_EASE_TRANSITION,
            WEB_OUTLINE_NONE,
            { opacity: pressed ? 0.72 : 1 },
          ]}
        >
          <ChevronLeft size={16} color={theme.brand} strokeWidth={2.4} />
          <Text style={[styles.backText, { color: theme.brand }]}>
            {backLabel || dict.podsBackToDiscover}
          </Text>
        </Pressable>

        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: theme.textPrimary, flex: 1 }]}>
            {pod.title || pod.habitName}
          </Text>
          <Pressable
            onPress={() => {
              void handleCopyInvite();
            }}
            style={({ pressed }) => [
              BADGE_XS,
              WEB_EASE_TRANSITION,
              WEB_OUTLINE_NONE,
              getOutlinedBrandStyle(theme),
              { gap: 5, opacity: pressed ? 0.75 : 1 },
            ]}
          >
            {pod.isOpen ? (
              <Globe size={11.5} color={theme.brand} strokeWidth={2.2} />
            ) : (
              <Lock size={11.5} color={theme.brand} strokeWidth={2.2} />
            )}
            <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
              {pod.inviteCode}
            </Text>
            <Copy size={11} color={theme.brand} strokeWidth={2.2} />
          </Pressable>
        </View>

        {Boolean(pod.description) && (
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {pod.description}
          </Text>
        )}
      </View>

      {/* Card 1: Shared Habit & Pod Overview */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.softShadow,
          glassCard,
        ]}
      >
        <Pressable
          disabled={!myLinkedHabit}
          onPress={() => {
            if (myLinkedHabit) onOpenHabitDetail(myLinkedHabit.id);
          }}
          style={({ pressed }) => [
            styles.habitHeaderRow,
            WEB_OUTLINE_NONE,
            { opacity: pressed && myLinkedHabit ? 0.78 : 1 },
          ]}
        >
          <View style={[styles.iconBox, { backgroundColor: pastel.bg }]}>
            <HabitIcon name={pod.habitIcon} size={19} color={pastel.fg} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text numberOfLines={1} style={[styles.habitName, { color: theme.textPrimary }]}>
              {pod.habitName}
            </Text>
            <Text numberOfLines={1} style={[styles.metaText, { color: theme.textSecondary }]}>
              {getTimeOfDayLabel(lang, pod.habitTimeOfDay)} · {pod.habitTime} ·{' '}
              {pod.habitType === 'counter'
                ? `${pod.habitTarget} ${pod.habitUnit}`
                : dict.simpleCheckin}
            </Text>
          </View>
          <View style={styles.overviewRightStack}>
            <View style={styles.overviewAvatarStack}>
              {pod.members.slice(0, 4).map((m, i) => (
                <View
                  key={m.userId}
                  style={i > 0 ? { marginLeft: -7 } : undefined}
                >
                  <KoraAvatar
                    size={20}
                    avatarUrl={m.avatarUrl}
                    name={m.displayName}
                    theme={theme}
                    borderColor={theme.card}
                    borderWidth={1.5}
                  />
                </View>
              ))}
            </View>
            <Text
              style={[
                styles.progressCount,
                { color: todayPct >= 100 ? '#22C55E' : theme.brand },
              ]}
            >
              {todayDoneCount}/{totalMembers}
            </Text>
            {myLinkedHabit && (
              <ChevronRight size={17} color={theme.textSecondary} strokeWidth={2.1} />
            )}
          </View>
        </Pressable>

        {/* Full-width Group Today Progress Line */}
        <View
          style={[
            styles.progressTrack,
            { backgroundColor: theme.surfaceSubtle },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: todayPct >= 100 ? '#22C55E' : '#10B981',
                width: `${todayPct}%`,
              },
            ]}
          />
        </View>

        {/* 3 Clean Group Stats */}
        <View style={[styles.statsFooter, { borderTopColor: theme.surfaceSubtle }]}>
          <View style={styles.statCell}>
            <View style={styles.statValRow}>
              <Flame size={14} color={theme.amber} strokeWidth={2.2} />
              <Text style={[styles.statVal, { color: theme.amber }]}>
                {podStreak}
              </Text>
            </View>
            <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
              {dict.podsStreakMetric}
            </Text>
          </View>
          <View
            style={[
              styles.statCell,
              styles.statCellMid,
              { borderColor: theme.surfaceSubtle },
            ]}
          >
            <Text style={[styles.statVal, { color: theme.textPrimary }]}>
              {pod.challengeDays > 0
                ? dict.podsChallengeDay(clampedDay, pod.challengeDays)
                : dict.podsDailyOngoing}
            </Text>
            <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
              {dict.podsChallengeMetric}
            </Text>
          </View>
          <View style={styles.statCell}>
            <Text style={[styles.statVal, { color: theme.brand }]}>
              {podWeeklyRate}%
            </Text>
            <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
              {dict.podsWeeklyMetric}
            </Text>
          </View>
        </View>
      </View>

      {/* Folder Tabs Switch: Members (Standings + Notes + Cheers) | Stats (Charts + Export/Share) */}
      <FolderTabsSheet<PodDetailTab>
        theme={theme}
        activeKey={detailTab}
        onChange={setDetailTab}
        tabs={[
          {
            key: 'members',
            label: `${dict.podsTabMembers} (${pod.members.length})`,
          },
          { key: 'stats', label: dict.podsTabStats },
        ]}
      >
      <View style={styles.sheetInnerStack}>
      {detailTab === 'members' ? (
        <>
          {/* Weekly Pod Challenge Progress Banner */}
          <View
            style={[
              styles.weeklyGoalCard,
              {
                backgroundColor: theme.isDark
                  ? 'rgba(16, 185, 129, 0.12)'
                  : 'rgba(16, 185, 129, 0.08)',
                borderColor: theme.isDark
                  ? 'rgba(16, 185, 129, 0.28)'
                  : 'rgba(16, 185, 129, 0.22)',
              },
            ]}
          >
            <View style={styles.weeklyGoalTop}>
              <Text style={[styles.weeklyGoalTitle, { color: theme.textPrimary }]}>
                {dict.podWeeklyGoalTitle}
              </Text>
              <Text style={[styles.weeklyGoalPct, { color: '#10B981' }]}>
                {podWeeklyRate}% / 75%
              </Text>
            </View>
            <View style={[styles.weeklyGoalTrack, { backgroundColor: theme.surfaceSubtle }]}>
              <View
                style={[
                  styles.weeklyGoalFill,
                  {
                    backgroundColor: podWeeklyRate >= 75 ? '#22C55E' : '#10B981',
                    width: `${Math.min(100, Math.round((podWeeklyRate / 75) * 100))}%`,
                  },
                ]}
              />
            </View>
            <Text style={[styles.weeklyGoalSub, { color: theme.textSecondary }]}>
              {dict.podWeeklyGoalSub(podWeeklyRate, 75)}
            </Text>
          </View>

          {/* Standings Leaderboard & Members + 7-Day Rhythm Dots */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
              {dict.podsLeaderboardTitle} ({pod.members.length}/{pod.maxMembers})
            </Text>
            {myRankEntry && (
              <Text style={[styles.myRankHeaderTag, { color: theme.brand }]}>
                {dict.podsYourRankBadge(myRankEntry.rank)}
              </Text>
            )}
          </View>
      <View
        style={[
          styles.membersCard,
          { backgroundColor: theme.surfaceSubtle },
        ]}
      >
        {rankedMembers.map(({ member, rate7, rank }, idx) => {
          const isMe = member.userId === currentUserId;
          const isHost = member.userId === pod.creatorId;
          const rankBg =
            rank === 1
              ? theme.amber
              : rank === 2
              ? theme.brand
              : theme.surfaceHover;
          const rankColor =
            rank <= 2 ? '#FFFFFF' : theme.textPrimary;
          const myActionToday = pod.todayCheers.find(
            (c) =>
              c.senderId === currentUserId && c.targetUserId === member.userId
          );

          const statusLabel =
            member.todayStatus === 'done'
              ? member.completedAt
                ? dict.podsDoneAt(member.completedAt)
                : dict.podsStatusDone
              : member.todayStatus === 'rest'
              ? dict.podsStatusRest
              : dict.podsStatusPending;
          const statusColor =
            member.todayStatus === 'done'
              ? theme.mint
              : member.todayStatus === 'rest'
              ? theme.amber
              : theme.textSecondary;
          const statusBg =
            member.todayStatus === 'done'
              ? theme.mintSoft
              : member.todayStatus === 'rest'
              ? theme.amberSoft
              : theme.surfaceSubtle;

          return (
            <View
              key={member.userId}
              style={[
                styles.memberBlock,
                idx > 0 && {
                  borderTopColor: theme.lineMuted,
                  borderTopWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <View style={styles.memberTopRow}>
                <View style={styles.avatarRankWrap}>
                  <KoraAvatar
                    size={36}
                    avatarUrl={member.avatarUrl}
                    name={member.displayName}
                    theme={theme}
                  />
                  <View
                    style={[
                      styles.avatarRankBadge,
                      {
                        backgroundColor: rankBg,
                        borderColor: theme.card,
                      },
                    ]}
                  >
                    <Text style={[styles.avatarRankText, { color: rankColor }]}>
                      {rank}
                    </Text>
                  </View>
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <View style={styles.memberNameLine}>
                    <Text
                      numberOfLines={1}
                      style={[styles.memberName, { color: theme.textPrimary }]}
                    >
                      {member.displayName}
                    </Text>
                    {isHost && (
                      <Text style={[styles.roleTag, { color: theme.amber }]}>
                        · {dict.podsHostBadge}
                      </Text>
                    )}
                    {isMe && (
                      <Text style={[styles.roleTag, { color: theme.brand }]}>
                        ({dict.podsYouBadge})
                      </Text>
                    )}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[styles.memberStreak, { color: theme.textSecondary }]}
                  >
                    {dict.streakShort(member.currentStreak)} · {rate7}%
                  </Text>
                </View>

                <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
                  <Text style={[styles.statusText, { color: statusColor }]}>
                    {statusLabel}
                  </Text>
                </View>
              </View>

              {/* 7-Day Rhythm Strip + Contextual Action */}
              <View style={styles.memberBottomRow}>
                <View style={styles.dotsRow}>
                  {last7Keys.map((dayKey) => {
                    const st = member.recentDays[dayKey] ?? 'pending';
                    const dotBg =
                      st === 'done'
                        ? theme.mint
                        : st === 'rest'
                        ? theme.amber
                        : theme.surfaceSubtle;
                    return (
                      <View
                        key={dayKey}
                        style={[styles.dayDot, { backgroundColor: dotBg }]}
                      />
                    );
                  })}
                </View>

                {!isMe && (
                  <View style={styles.actionsRight}>
                    {member.todayStatus === 'pending' ? (
                      <Pressable
                        disabled={Boolean(myActionToday)}
                        onPress={() => {
                          void cheerPodMember(
                            pod.id,
                            member.userId,
                            member.displayName,
                            '👋'
                          );
                        }}
                        style={({ pressed }) => [
                          styles.nudgeBtn,
                          WEB_EASE_TRANSITION,
                          WEB_OUTLINE_NONE,
                          myActionToday
                            ? { backgroundColor: theme.surfaceSubtle }
                            : getOutlinedBrandStyle(theme),
                          { opacity: pressed ? 0.75 : 1 },
                        ]}
                      >
                        <Text
                          style={[
                            styles.nudgeText,
                            {
                              color: myActionToday
                                ? theme.textSecondary
                                : theme.brand,
                            },
                          ]}
                        >
                          👋 {myActionToday ? dict.podsNudgedBtn : dict.podsNudgeBtn}
                        </Text>
                      </Pressable>
                    ) : (
                      (['👏', '🔥'] as const).map((emoji) => {
                        const sentThis = myActionToday?.emoji === emoji;
                        const locked = Boolean(myActionToday);
                        return (
                          <Pressable
                            key={emoji}
                            disabled={locked}
                            onPress={() => {
                              void cheerPodMember(
                                pod.id,
                                member.userId,
                                member.displayName,
                                emoji
                              );
                            }}
                            style={({ pressed }) => [
                              styles.cheerBtn,
                              WEB_EASE_TRANSITION,
                              WEB_OUTLINE_NONE,
                              sentThis
                                ? getOutlinedBrandStyle(theme)
                                : { backgroundColor: theme.surfaceSubtle },
                              {
                                opacity:
                                  locked && !sentThis ? 0.42 : pressed ? 0.72 : 1,
                              },
                            ]}
                          >
                            <Text style={styles.cheerEmoji}>{emoji}</Text>
                          </Pressable>
                        );
                      })
                    )}
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>

      {/* Card 3: Structured Daily Check-in Shares (Light Journal) */}
      <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
        {dict.podsJournalTitle}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surfaceSubtle },
        ]}
      >
        <View
          style={[
            styles.journalComposerBox,
            { backgroundColor: theme.card },
          ]}
        >
          <TextInput
            value={noteDraft}
            onChangeText={setNoteDraft}
            placeholder={dict.podsJournalPlaceholder}
            placeholderTextColor={theme.textSecondary}
            maxLength={200}
            multiline
            style={[
              styles.journalInput,
              WEB_OUTLINE_NONE,
              { color: theme.textPrimary },
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={dict.podsJournalSendBtn}
            disabled={!noteDraft.trim() || postingNote}
            onPress={() => {
              void handlePostNote();
            }}
            style={({ pressed }) => [
              styles.journalSendIconBtn,
              WEB_EASE_TRANSITION,
              WEB_OUTLINE_NONE,
              noteDraft.trim()
                ? getOutlinedBrandStyle(theme)
                : { backgroundColor: 'transparent' },
              {
                opacity:
                  !noteDraft.trim() || postingNote ? 0.45 : pressed ? 0.72 : 1,
              },
            ]}
          >
            {postingNote ? (
              <ActivityIndicator size="small" color={theme.brand} />
            ) : (
              <Send
                size={14}
                color={noteDraft.trim() ? theme.brand : theme.textSecondary}
                strokeWidth={2.2}
              />
            )}
          </Pressable>
        </View>

        {pod.notes.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            {dict.podsJournalEmpty}
          </Text>
        ) : (
          <View style={styles.journalList}>
            {pod.notes.map((note, nIdx) => {
              const isMine = note.userId === currentUserId;
              const snapLabel =
                note.statusSnapshot === 'done'
                  ? dict.podsStatusDone
                  : note.statusSnapshot === 'rest'
                  ? dict.podsStatusRest
                  : dict.podsStatusPending;
              const snapColor =
                note.statusSnapshot === 'done'
                  ? theme.mint
                  : note.statusSnapshot === 'rest'
                  ? theme.amber
                  : theme.textSecondary;
              const snapBg =
                note.statusSnapshot === 'done'
                  ? theme.mintSoft
                  : note.statusSnapshot === 'rest'
                  ? theme.amberSoft
                  : theme.surfaceSubtle;
              const createdDate = new Date(note.createdAt);
              const hhmm = Number.isNaN(createdDate.getTime())
                ? note.dateKey
                : `${String(createdDate.getHours()).padStart(2, '0')}:${String(
                    createdDate.getMinutes()
                  ).padStart(2, '0')}`;
              return (
                <View
                  key={note.id}
                  style={[
                    styles.journalRow,
                    nIdx > 0 && {
                      borderTopColor: theme.lineMuted,
                      borderTopWidth: StyleSheet.hairlineWidth,
                      paddingTop: 10,
                    },
                  ]}
                >
                  <KoraAvatar
                    size={28}
                    name={note.authorName}
                    avatarUrl={note.authorAvatarUrl}
                    theme={theme}
                  />
                  <View style={styles.journalBodyCol}>
                    <View style={styles.journalMetaLine}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.journalAuthorName,
                          { color: theme.textPrimary },
                        ]}
                      >
                        {isMine ? dict.podsYouBadge : note.authorName}
                      </Text>
                      <View
                        style={[styles.journalSnapPill, { backgroundColor: snapBg }]}
                      >
                        <Text
                          style={[styles.journalSnapText, { color: snapColor }]}
                        >
                          {snapLabel}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.journalTimeText,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {hhmm}
                      </Text>
                    </View>
                    <Text
                      style={[styles.journalContent, { color: theme.textPrimary }]}
                    >
                      {note.content}
                    </Text>
                    <View style={styles.journalFooterRow}>
                      <Pressable
                        onPress={() => {
                          void togglePodNoteCheer(pod.id, note.id);
                        }}
                        style={({ pressed }) => [
                          styles.noteCheerChip,
                          WEB_EASE_TRANSITION,
                          WEB_OUTLINE_NONE,
                          note.cheeredByMe
                            ? getOutlinedBrandStyle(theme)
                            : {
                                backgroundColor: theme.surfaceSubtle,
                                borderWidth: 1,
                                borderColor: 'transparent',
                              },
                          { opacity: pressed ? 0.72 : 1 },
                        ]}
                      >
                        <Text style={styles.noteCheerEmoji}>👏</Text>
                        {note.cheerCount > 0 && (
                          <Text
                            style={[
                              styles.noteCheerCount,
                              {
                                color: note.cheeredByMe
                                  ? theme.brand
                                  : theme.textSecondary,
                              },
                            ]}
                          >
                            {note.cheerCount}
                          </Text>
                        )}
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Card 4: Quiet Activity Feed Today */}
      <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
        {dict.podsDetailActivityTitle}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surfaceSubtle },
        ]}
      >
        {pod.todayCheers.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            {dict.podsDetailNoActivity}
          </Text>
        ) : (
          <View style={styles.activityList}>
            {pod.todayCheers.map((c) => {
              const targetName =
                memberNameById.get(c.targetUserId) ||
                (c.targetUserId === currentUserId ? dict.podsYouBadge : 'Teammate');
              const senderDisplay =
                c.senderId === currentUserId ? dict.podsYouBadge : c.senderName;
              const verb =
                c.emoji === '👋'
                  ? lang === 'vi'
                    ? 'nhắc nhẹ'
                    : 'nudged'
                  : lang === 'vi'
                  ? 'cổ vũ'
                  : 'cheered';
              return (
                <View key={c.id} style={styles.activityRow}>
                  <Text style={styles.activityEmoji}>{c.emoji}</Text>
                  <Text
                    style={[styles.activityText, { color: theme.textPrimary }]}
                  >
                    <Text style={{ fontFamily: FONTS.semiBold }}>
                      {senderDisplay}
                    </Text>{' '}
                    {verb}{' '}
                    <Text style={{ fontFamily: FONTS.semiBold }}>
                      {targetName}
                    </Text>
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
        </>
      ) : (
        <>
          {/* Export & Share Actions Bar */}
          <View style={styles.exportActionsRow}>
            <Pressable
              onPress={() => {
                void handleShareReport();
              }}
              style={({ pressed }) => [
                styles.exportBtn,
                WEB_EASE_TRANSITION,
                WEB_OUTLINE_NONE,
                getOutlinedBrandStyle(theme),
                { flex: 1, opacity: pressed ? 0.78 : 1 },
              ]}
            >
              <Share2 size={14} color={theme.brand} strokeWidth={2.2} />
              <Text style={[styles.exportBtnText, { color: theme.brand }]}>
                {dict.podsShareReportBtn}
              </Text>
            </Pressable>

            {Platform.OS === 'web' && (
              <>
                <Pressable
                  disabled={exportingPng}
                  onPress={() => {
                    void handleDownloadPng();
                  }}
                  style={({ pressed }) => [
                    styles.exportBtn,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    getOutlinedBrandStyle(theme),
                    { flex: 1, opacity: exportingPng ? 0.6 : pressed ? 0.78 : 1 },
                  ]}
                >
                  {exportingPng ? (
                    <ActivityIndicator size="small" color={theme.brand} />
                  ) : (
                    <>
                      <Download size={14} color={theme.brand} strokeWidth={2.2} />
                      <Text style={[styles.exportBtnText, { color: theme.brand }]}>
                        {dict.podsDownloadPngBtn}
                      </Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  onPress={handleDownloadCsv}
                  style={({ pressed }) => [
                    styles.exportBtn,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    getOutlinedBrandStyle(theme),
                    { opacity: pressed ? 0.78 : 1 },
                  ]}
                >
                  <FileSpreadsheet
                    size={14}
                    color={theme.brand}
                    strokeWidth={2.2}
                  />
                  <Text style={[styles.exportBtnText, { color: theme.brand }]}>
                    {dict.podsDownloadCsvBtn}
                  </Text>
                </Pressable>
              </>
            )}
          </View>

          {/* 4-Metric Clean 2x2 Summary Grid */}
          <View
            style={[
              styles.kpiGridCard,
              { backgroundColor: theme.surfaceSubtle },
            ]}
          >
            <View style={styles.kpiGridRow}>
              <View
                style={[
                  styles.kpiCell,
                  styles.kpiCellRightBorder,
                  { borderColor: theme.card },
                ]}
              >
                <Text style={[styles.kpiVal, { color: theme.brand }]}>
                  {completedSlots7d}/{totalSlots7d}
                </Text>
                <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
                  {dict.podsStatsTotalCheckins}
                </Text>
              </View>
              <View style={styles.kpiCell}>
                <Text style={[styles.kpiVal, { color: theme.textPrimary }]}>
                  {avgDailyValue}/{totalMembers}
                </Text>
                <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
                  {dict.podsStatsAvgDaily}
                </Text>
              </View>
            </View>
            <View style={[styles.kpiDivider, { backgroundColor: theme.surfaceSubtle }]} />
            <View style={styles.kpiGridRow}>
              <View
                style={[
                  styles.kpiCell,
                  styles.kpiCellRightBorder,
                  { borderColor: theme.surfaceSubtle },
                ]}
              >
                <Text style={[styles.kpiVal, { color: theme.mint }]}>
                  {bestBar && bestBar.doneCount > 0
                    ? `${bestBar.label} (${bestBar.doneCount})`
                    : '—'}
                </Text>
                <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
                  {dict.podsStatsPeakDay}
                </Text>
              </View>
              <View style={styles.kpiCell}>
                <Text style={[styles.kpiVal, { color: theme.amber }]}>
                  {pod.todayCheers.length + pod.notes.length}
                </Text>
                <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
                  {dict.podsStatsInteractions}
                </Text>
              </View>
            </View>
          </View>

          {/* Chart 1: 7-Day Group Bar Chart */}
          <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
            {dict.podsStatsSectionTitle}
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surfaceSubtle },
            ]}
          >
            <View style={styles.barChartRow}>
              {weeklyBars.map((bar) => {
                const fillColor =
                  bar.doneCount === 0
                    ? theme.surfaceHover
                    : bar.pct >= 100
                    ? '#22C55E'
                    : bar.pct >= 50
                    ? '#10B981'
                    : '#34D399';
                return (
                  <View key={bar.key} style={styles.barCol}>
                    <Text
                      style={[
                        styles.barCountLbl,
                        {
                          color:
                            bar.doneCount > 0
                              ? theme.textPrimary
                              : theme.textSecondary,
                        },
                      ]}
                    >
                      {bar.doneCount}
                    </Text>
                    <View
                      style={[
                        styles.barTrackVertical,
                        { backgroundColor: theme.card },
                      ]}
                    >
                      <View
                        style={[
                          styles.barFillVertical,
                          {
                            backgroundColor: fillColor,
                            height: `${Math.max(
                              bar.doneCount > 0 ? 18 : 8,
                              bar.pct
                            )}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.barDayLbl,
                        {
                          color: bar.isTodayBar
                            ? theme.brand
                            : theme.textSecondary,
                          fontFamily: bar.isTodayBar ? FONTS.bold : FONTS.medium,
                        },
                      ]}
                    >
                      {bar.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Chart 2: Today Status Breakdown Strip */}
          <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
            {dict.podsStatsTodayBreakdown}
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surfaceSubtle },
            ]}
          >
            <View
              style={[
                styles.splitBarTrack,
                { backgroundColor: theme.card },
              ]}
            >
              {todayDoneOnly > 0 && (
                <View
                  style={{
                    flex: todayDoneOnly,
                    height: '100%',
                    backgroundColor: theme.mint,
                  }}
                />
              )}
              {todayRestOnly > 0 && (
                <View
                  style={{
                    flex: todayRestOnly,
                    height: '100%',
                    backgroundColor: theme.amber,
                  }}
                />
              )}
              {todayPendingOnly > 0 && (
                <View
                  style={{
                    flex: todayPendingOnly,
                    height: '100%',
                    backgroundColor: theme.surfaceHover,
                  }}
                />
              )}
            </View>
            <View style={styles.splitLegendRow}>
              <View style={styles.splitLegendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: theme.mint }]}
                />
                <Text
                  style={[styles.legendText, { color: theme.textSecondary }]}
                >
                  {dict.podsStatusDone}: {todayDoneOnly}
                </Text>
              </View>
              <View style={styles.splitLegendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: theme.amber }]}
                />
                <Text
                  style={[styles.legendText, { color: theme.textSecondary }]}
                >
                  {dict.podsStatusRest}: {todayRestOnly}
                </Text>
              </View>
              <View style={styles.splitLegendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: theme.surfaceHover },
                  ]}
                />
                <Text
                  style={[styles.legendText, { color: theme.textSecondary }]}
                >
                  {dict.podsStatusPending}: {todayPendingOnly}
                </Text>
              </View>
            </View>
          </View>

          {/* Chart 3: Member 7-Day Horizontal Consistency Bars */}
          <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
            {dict.podsStatsMemberCompareTitle}
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surfaceSubtle },
            ]}
          >
            {rankedMembers.map(({ member, doneDays7, rate7, rank }) => {
              const isMe = member.userId === currentUserId;
              const barColor =
                rank === 1 ? '#22C55E' : isMe ? '#10B981' : '#34D399';
              return (
                <View key={member.userId} style={styles.compareRow}>
                  <View style={styles.compareTop}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.compareName,
                        { color: theme.textPrimary },
                      ]}
                    >
                      #{rank} {member.displayName}
                      {isMe ? ` (${dict.podsYouBadge})` : ''}
                    </Text>
                    <Text style={[styles.compareVal, { color: theme.brand }]}>
                      {doneDays7}/7 · {rate7}%
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.compareTrack,
                      { backgroundColor: theme.card },
                    ]}
                  >
                    <View
                      style={[
                        styles.compareFill,
                        {
                          backgroundColor: barColor,
                          width: `${Math.max(rate7 > 0 ? 6 : 0, rate7)}%`,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}
      </View>
      </FolderTabsSheet>

      {/* Bottom Neutral Ghost Leave / Delete Action */}
      <View style={styles.bottomActions}>

        {isCreator ? (
          <Pressable
            onPress={() => setDeleteConfirmOpen(true)}
            style={(statePress) => {
              const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
              return [
                styles.ghostLeaveBtn,
                WEB_EASE_TRANSITION,
                WEB_OUTLINE_NONE,
                {
                  backgroundColor:
                    statePress.pressed || hovered
                      ? 'rgba(225, 29, 72, 0.12)'
                      : 'transparent',
                  opacity: statePress.pressed ? 0.72 : 1,
                },
              ];
            }}
          >
            <Trash2 size={15} color={theme.danger} strokeWidth={2} />
            <Text style={[styles.ghostLeaveText, { color: theme.danger }]}>
              {dict.podsDeleteBtn}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => {
              void handleLeave();
            }}
            style={(statePress) => {
              const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
              return [
                styles.ghostLeaveBtn,
                WEB_EASE_TRANSITION,
                WEB_OUTLINE_NONE,
                {
                  backgroundColor:
                    statePress.pressed || hovered
                      ? theme.surfaceSubtle
                      : 'transparent',
                  opacity: statePress.pressed ? 0.72 : 1,
                },
              ];
            }}
          >
            <LogOut size={15} color={theme.textSecondary} strokeWidth={2} />
            <Text style={[styles.ghostLeaveText, { color: theme.textSecondary }]}>
              {dict.podsLeaveBtn}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Delete Pod Confirmation Modal (Creator Only) */}
      <Modal
        visible={deleteConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deletingPod) setDeleteConfirmOpen(false);
        }}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => {
            if (!deletingPod) setDeleteConfirmOpen(false);
          }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[styles.confirmCard, { backgroundColor: theme.card }]}
          >
            <View style={styles.confirmHeaderRow}>
              <View
                style={[styles.confirmIconBox, { backgroundColor: 'rgba(225, 29, 72, 0.12)' }]}
              >
                <Trash2 size={18} color={theme.danger} strokeWidth={2.2} />
              </View>
              <Pressable
                disabled={deletingPod}
                onPress={() => setDeleteConfirmOpen(false)}
                style={[
                  styles.modalCloseBtn,
                  WEB_OUTLINE_NONE,
                  { backgroundColor: theme.surfaceSubtle },
                ]}
              >
                <X size={16} color={theme.textSecondary} strokeWidth={2.2} />
              </Pressable>
            </View>
            <Text style={[styles.confirmTitle, { color: theme.textPrimary }]}>
              {dict.podsDeleteConfirmTitle(pod.title || pod.habitName)}
            </Text>
            <Text style={[styles.confirmSub, { color: theme.textSecondary }]}>
              {dict.podsDeleteConfirmSub}
            </Text>
            <View style={styles.confirmActionsRow}>
              <Pressable
                disabled={deletingPod}
                onPress={() => setDeleteConfirmOpen(false)}
                style={({ pressed }) => [
                  styles.confirmCancelBtn,
                  WEB_EASE_TRANSITION,
                  WEB_OUTLINE_NONE,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.confirmBtnText, { color: theme.textSecondary }]}
                >
                  {dict.cancelBtn}
                </Text>
              </Pressable>
              <Pressable
                disabled={deletingPod}
                onPress={() => {
                  void handleConfirmDelete();
                }}
                style={({ pressed }) => [
                  styles.confirmDeleteBtn,
                  WEB_EASE_TRANSITION,
                  WEB_OUTLINE_NONE,
                  {
                    backgroundColor: theme.danger,
                    opacity: deletingPod ? 0.65 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                {deletingPod ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={[styles.confirmBtnText, { color: '#FFFFFF' }]}>
                    {dict.podsConfirmDeleteBtn}
                  </Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
    gap: 12,
  },
  sheetInnerStack: {
    gap: 12,
  },
  header: {
    paddingTop: 4,
    gap: 4,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
    marginBottom: 4,
  },
  backText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    lineHeight: 18.5,
  },
  sectionHeader: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    marginTop: 4,
    paddingHorizontal: 2,
    letterSpacing: 0.2,
  },
  card: {
    borderRadius: RADII.card,
    padding: 14,
    gap: 12,
  },
  membersCard: {
    borderRadius: RADII.card,
    overflow: 'hidden',
  },
  softShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  habitHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  habitName: {
    fontFamily: FONTS.semiBold,
    fontSize: 14.5,
  },
  metaText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  overviewRightStack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  overviewAvatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressSection: {
    gap: 6,
  },
  progressHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  progressCount: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  statsFooter: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    marginHorizontal: -14,
    marginBottom: -14,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    gap: 2,
  },
  statCellMid: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  statValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statVal: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontFamily: FONTS.medium,
    fontSize: 11,
  },
  barChartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 4,
    paddingBottom: 2,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  barCountLbl: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  barTrackVertical: {
    width: 18,
    height: 52,
    borderRadius: 9,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFillVertical: {
    width: '100%',
    borderRadius: 9,
  },
  barDayLbl: {
    fontSize: 11,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 4,
  },
  myRankHeaderTag: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  avatarRankWrap: {
    position: 'relative',
    width: 36,
    height: 36,
    flexShrink: 0,
  },
  avatarRankBadge: {
    position: 'absolute',
    right: -3,
    bottom: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3.5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRankText: {
    fontFamily: FONTS.extraBold,
    fontSize: 9.5,
    lineHeight: 11,
    fontVariant: ['tabular-nums'],
  },
  memberBlock: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 6,
  },
  memberTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  memberNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  memberName: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
  roleTag: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
  },
  memberStreak: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: RADII.pill,
  },
  statusText: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
  },
  memberBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 46,
    gap: 8,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dayDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  actionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  nudgeBtn: {
    height: 24,
    paddingHorizontal: 9,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nudgeText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
  },
  cheerBtn: {
    width: 26,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cheerEmoji: {
    fontSize: 12.5,
  },
  emptyText: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  activityList: {
    gap: 8,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activityEmoji: {
    fontSize: 14,
  },
  activityText: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    flex: 1,
  },
  bottomActions: {
    gap: 8,
    marginTop: 4,
  },
  inviteBtn: {
    height: 42,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  inviteBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
  ghostLeaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADII.pill,
  },
  ghostLeaveText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
  journalComposerBox: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: RADII.input,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    minHeight: 44,
    gap: 6,
  },
  journalInput: {
    flex: 1,
    minHeight: 32,
    maxHeight: 96,
    paddingTop: 6,
    paddingBottom: 6,
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
  },
  journalSendIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  journalList: {
    gap: 10,
    marginTop: 2,
  },
  journalRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  journalBodyCol: {
    flex: 1,
    gap: 4,
  },
  journalMetaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  journalAuthorName: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    maxWidth: 140,
  },
  journalSnapPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  journalSnapText: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
  },
  journalTimeText: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    marginLeft: 'auto',
  },
  journalContent: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
  },
  journalFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  noteCheerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 26,
    paddingHorizontal: 9,
    borderRadius: RADII.pill,
  },
  noteCheerEmoji: {
    fontSize: 12.5,
  },
  noteCheerCount: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 21, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  confirmCard: {
    borderRadius: 22,
    padding: 18,
    gap: 10,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  confirmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  confirmIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16.5,
  },
  confirmSub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  confirmActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  confirmCancelBtn: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeleteBtn: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
  exportActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  exportBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  exportBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
  },
  kpiGridCard: {
    borderRadius: RADII.card,
    overflow: 'hidden',
  },
  kpiGridRow: {
    flexDirection: 'row',
  },
  kpiCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 2,
  },
  kpiCellRightBorder: {
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  kpiDivider: {
    height: StyleSheet.hairlineWidth,
  },
  kpiVal: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  splitBarTrack: {
    height: 10,
    borderRadius: 999,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  splitLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  splitLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  compareRow: {
    gap: 4,
  },
  compareTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  compareName: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    flex: 1,
  },
  compareVal: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  compareTrack: {
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
  compareFill: {
    height: '100%',
    borderRadius: 999,
  },
  weeklyGoalCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    gap: 7,
  },
  weeklyGoalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  weeklyGoalTitle: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
  weeklyGoalPct: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  weeklyGoalTrack: {
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
  weeklyGoalFill: {
    height: '100%',
    borderRadius: 999,
  },
  weeklyGoalSub: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
  },
});

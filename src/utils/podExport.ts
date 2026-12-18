import { Language, MicroPodDetail, PodMember } from '../types/habit';

export interface PodRankedEntry {
  member: PodMember;
  doneDays7: number;
  strictDone7: number;
  rate7: number;
  rank: number;
}

export interface PodWeeklyBar {
  key: string;
  label: string;
  doneCount: number;
  pct: number;
  isTodayBar: boolean;
}

export interface PodStatsReportPayload {
  pod: MicroPodDetail;
  lang: Language;
  todayDoneCount: number;
  totalMembers: number;
  todayPct: number;
  podStreak: number;
  podWeeklyRate: number;
  completedSlots7d: number;
  totalSlots7d: number;
  avgDailyValue: string;
  bestBar?: PodWeeklyBar;
  weeklyBars: PodWeeklyBar[];
  rankedMembers: PodRankedEntry[];
  todayInteractions: number;
}

function slugifyFilePart(raw: string): string {
  return (
    raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'pod'
  );
}

/**
 * Builds a clean shareable plain-text summary for a Micro-Pod's weekly stats.
 */
export function buildPodSummaryText(payload: PodStatsReportPayload): string {
  const { pod, lang, todayDoneCount, totalMembers, podStreak, podWeeklyRate, bestBar, rankedMembers } =
    payload;
  const title = pod.title || pod.habitName;
  const topLines = rankedMembers
    .slice(0, 5)
    .map(
      (r) =>
        `#${r.rank} ${r.member.displayName} — ${r.rate7}% (${r.member.currentStreak}d)`
    )
    .join('\n');

  if (lang === 'vi') {
    return [
      `📊 Kora · Thống kê nhóm "${title}"`,
      `• Thói quen: ${pod.habitName} (${pod.habitTime})`,
      `• Hôm nay: ${todayDoneCount}/${totalMembers} thành viên giữ nhịp`,
      `• Tỷ lệ tuần (7 ngày): ${podWeeklyRate}% · Chuỗi nhóm: ${podStreak} ngày`,
      bestBar && bestBar.doneCount > 0
        ? `• Ngày cao nhất: ${bestBar.label} (${bestBar.doneCount}/${totalMembers})`
        : '',
      '',
      '🏆 Xếp hạng hiện tại:',
      topLines,
      '',
      `Mã mời nhóm: ${pod.inviteCode}`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `📊 Kora · "${title}" Pod Insights`,
    `• Habit: ${pod.habitName} (${pod.habitTime})`,
    `• Today: ${todayDoneCount}/${totalMembers} checked in`,
    `• 7-Day Consistency: ${podWeeklyRate}% · Pod Streak: ${podStreak}d`,
    bestBar && bestBar.doneCount > 0
      ? `• Best Day: ${bestBar.label} (${bestBar.doneCount}/${totalMembers})`
      : '',
    '',
    '🏆 Current Standings:',
    topLines,
    '',
    `Invite Code: ${pod.inviteCode}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Builds a UTF-8 CSV report (with BOM for Excel) containing member rankings and 7-day history.
 */
export function buildPodStatsCsv(payload: PodStatsReportPayload): {
  filename: string;
  csv: string;
} {
  const { pod, weeklyBars, rankedMembers, podWeeklyRate, podStreak } = payload;
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

  const lines: string[] = [
    [esc('Pod'), esc(pod.title || pod.habitName), esc('Habit'), esc(pod.habitName)].join(','),
    [esc('7d Consistency %'), esc(`${podWeeklyRate}%`), esc('Pod Streak (days)'), esc(podStreak)].join(','),
    '',
    [
      esc('Rank'),
      esc('Member'),
      esc('Today Status'),
      esc('Streak (days)'),
      esc('7d Completed'),
      esc('7d Rate %'),
    ].join(','),
    ...rankedMembers.map((r) =>
      [
        esc(`#${r.rank}`),
        esc(r.member.displayName),
        esc(r.member.todayStatus),
        esc(r.member.currentStreak),
        esc(`${r.doneDays7}/7`),
        esc(`${r.rate7}%`),
      ].join(',')
    ),
    '',
    [esc('Day'), esc('Completed Count'), esc('Completion %')].join(','),
    ...weeklyBars.map((b) =>
      [esc(b.label), esc(b.doneCount), esc(`${b.pct}%`)].join(',')
    ),
  ];

  return {
    filename: `kora-pod-stats-${slugifyFilePart(pod.title || pod.habitName)}.csv`,
    csv: `\uFEFF${lines.join('\n')}`,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Renders a crisp Kora-styled PNG summary card for Web download or native-web sharing.
 */
export async function renderPodSummaryPngBlob(
  payload: PodStatsReportPayload
): Promise<{ blob: Blob; filename: string } | null> {
  if (typeof document === 'undefined') return null;

  const width = 960;
  const topMembers = payload.rankedMembers.slice(0, 5);
  const height = 670 + topMembers.length * 64;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const vi = payload.lang === 'vi';
  const title = payload.pod.title || payload.pod.habitName;

  // Background
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, width, height);

  // Header brand banner
  const grad = ctx.createLinearGradient(0, 0, width, 180);
  grad.addColorStop(0, '#0F766E');
  grad.addColorStop(1, '#10B981');
  drawRoundedRect(ctx, 40, 36, width - 80, 152, 28);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('KORA · MICRO-POD INSIGHTS', 76, 82);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(title.slice(0, 34), 76, 128);

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '500 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${payload.pod.habitName} · ${payload.pod.habitTime} · ${vi ? 'Mã' : 'Code'}: ${payload.pod.inviteCode}`,
    76,
    162
  );

  // 4 KPI Cards
  const kpis = [
    {
      label: vi ? 'Tỷ lệ 7 ngày' : '7-Day Rate',
      value: `${payload.podWeeklyRate}%`,
      color: '#0F766E',
    },
    {
      label: vi ? 'Chuỗi đồng lòng' : 'Pod Streak',
      value: `${payload.podStreak} ${vi ? 'ngày' : 'days'}`,
      color: '#D97706',
    },
    {
      label: vi ? 'Hôm nay' : 'Today',
      value: `${payload.todayDoneCount}/${payload.totalMembers}`,
      color: '#10B981',
    },
    {
      label: vi ? 'Trung bình/ngày' : 'Daily Avg',
      value: `${payload.avgDailyValue}/${payload.totalMembers}`,
      color: '#1C1917',
    },
  ];

  const cardW = (width - 80 - 36) / 4;
  kpis.forEach((kpi, idx) => {
    const x = 40 + idx * (cardW + 12);
    const y = 212;
    drawRoundedRect(ctx, x, y, cardW, 102, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.fillStyle = '#78716C';
    ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(kpi.label, x + 18, y + 36);
    ctx.fillStyle = kpi.color;
    ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(kpi.value, x + 18, y + 78);
  });

  // 7-Day Bar Chart Card
  drawRoundedRect(ctx, 40, 336, width - 80, 224, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.fillStyle = '#1C1917';
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    vi ? 'Nhịp hoàn thành 7 ngày gần nhất' : 'Last 7 Days Group Rhythm',
    70,
    378
  );

  const chartAreaW = width - 160;
  const colW = chartAreaW / 7;
  payload.weeklyBars.forEach((bar, i) => {
    const cx = 80 + i * colW + colW / 2;
    const trackH = 104;
    const trackY = 414;

    drawRoundedRect(ctx, cx - 16, trackY, 32, trackH, 16);
    ctx.fillStyle = '#F2ECE3';
    ctx.fill();

    const fillH = Math.max(bar.doneCount > 0 ? 20 : 8, Math.round((bar.pct / 100) * trackH));
    drawRoundedRect(ctx, cx - 16, trackY + trackH - fillH, 32, fillH, 16);
    ctx.fillStyle =
      bar.doneCount === 0
        ? '#E7DFD3'
        : bar.pct >= 100
        ? '#22C55E'
        : '#10B981';
    ctx.fill();

    ctx.fillStyle = '#1C1917';
    ctx.textAlign = 'center';
    ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${bar.doneCount}`, cx, trackY - 8);

    ctx.fillStyle = bar.isTodayBar ? '#0F766E' : '#78716C';
    ctx.font = `${bar.isTodayBar ? '700' : '600'} 15px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(bar.label, cx, trackY + trackH + 26);
  });
  ctx.textAlign = 'left';

  // Leaderboard Card
  const lbY = 582;
  const lbH = 68 + topMembers.length * 64;
  drawRoundedRect(ctx, 40, lbY, width - 80, lbH, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.fillStyle = '#1C1917';
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    vi ? 'Bảng xếp hạng thành viên' : 'Member Standings',
    70,
    lbY + 42
  );

  topMembers.forEach((entry, idx) => {
    const ry = lbY + 66 + idx * 62;
    const badgeColor =
      entry.rank === 1 ? '#D97706' : entry.rank === 2 ? '#0F766E' : '#78716C';
    drawRoundedRect(ctx, 70, ry + 6, 36, 30, 15);
    ctx.fillStyle = badgeColor;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`#${entry.rank}`, 88, ry + 27);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#1C1917';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(entry.member.displayName.slice(0, 24), 122, ry + 27);

    // Progress bar
    const barX = 480;
    const barW = 240;
    drawRoundedRect(ctx, barX, ry + 15, barW, 12, 6);
    ctx.fillStyle = '#F2ECE3';
    ctx.fill();
    if (entry.rate7 > 0) {
      drawRoundedRect(
        ctx,
        barX,
        ry + 15,
        Math.max(16, Math.round((entry.rate7 / 100) * barW)),
        12,
        6
      );
      ctx.fillStyle = entry.rank === 1 ? '#22C55E' : '#10B981';
      ctx.fill();
    }

    ctx.fillStyle = '#0F766E';
    ctx.textAlign = 'right';
    ctx.font = '700 16px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `${entry.rate7}% · ${entry.member.currentStreak}d`,
      width - 70,
      ry + 27
    );
    ctx.textAlign = 'left';
  });

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) return null;

  return {
    blob,
    filename: `kora-pod-${slugifyFilePart(title)}.png`,
  };
}

export function triggerWebBlobDownload(blob: Blob, filename: string): boolean {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return false;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

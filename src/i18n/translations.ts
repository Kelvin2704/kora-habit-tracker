import { FocusGoal, Language, TimeOfDay } from '../types/habit';

export const I18N = {
  en: {
    tagline: 'Small steps, daily rhythm',
    greetingWithName: (name: string) => `Hi, ${name}`,
    navToday: 'Today',
    navHabits: 'Habits',
    navDiscover: 'Discover',
    navInsights: 'Insights',
    navAccount: 'Account',
    navSettings: 'Settings',
    todayBadge: 'Today',
    historyBadge: 'History',
    upcomingBadge: 'Upcoming',
    jumpToday: 'Today',
    allDone: (name = '') =>
      name.trim()
        ? `Way to go, ${name.trim()} — every habit done today!`
        : 'Nailed it! Full discipline today',
    readyToStart: (name = '') =>
      name.trim() ? `Ready when you are, ${name.trim()}` : 'Ready for Day 1',
    completedOf: (c: number, t: number, name = '') => {
      const n = name.trim();
      if (t <= 0) return n ? `Ready when you are, ${n}` : 'Ready for Day 1';
      if (c <= 0) return n ? `Take your first calm step, ${n}` : 'Kick off your first step';
      if (c / t < 0.5) return n ? `Nice rhythm, ${n} — keep going` : 'Off to a good start — keep going';
      return n ? `Almost there, ${n} — finish strong!` : 'Almost there, finish strong!';
    },
    habitsPlanned: (n: number) => `${n} habits planned`,
    schedulePreview: 'Schedule preview only',
    dayStreak: (s: number) => `${s} day streak`,
    restCount: (r: number) => `${r} rest`,
    dailyTimeline: 'Daily Rhythm',
    plannedSchedule: 'Planned Schedule',
    plannedCount: (n: number) => `${n} planned`,
    nowLabel: 'Now',
    addHabitSlot: 'Add habit to your rhythm',
    noHabits: 'No habits scheduled yet',
    noHabitsSub: 'Tap + to create your first habit or pick one from the library.',
    noHabitsPastTitle: 'No habits tracked on this day',
    noHabitsPastSub: 'Habits only apply from the date they were created so your history stays accurate.',
    browseLibraryCta: 'Browse Habit Templates',
    createFirstCta: 'Create First Habit',
    Anytime: 'Anytime',
    Morning: 'Morning',
    Afternoon: 'Afternoon',
    Evening: 'Evening',
    allPeriods: 'All',
    restDay: 'Rest Day',
    undoRest: 'Undo Rest Day',
    skipRest: 'Skip / Rest Day',
    decrease: 'Decrease Count',
    editHabit: 'Edit Habit',
    archiveHabit: 'Pause Habit',
    restoreHabit: 'Resume Habit',
    deleteHabit: 'Delete Habit',
    minUnit: 'min',
    streakShort: (s: number) => `${s}d streak`,
    detailCurrentStreak: 'Current Streak',
    detailBestStreak: 'Best Streak',
    detail30DayRate: 'Consistency',
    detailHistoryTitle: 'Last 30 Days',
    detailNote: 'Personal Note',
    detailNoNote: (name = '') =>
      name.trim()
        ? `Even on low-energy days, ${name.trim()}, showing up gently is enough — don't give up.`
        : 'Show up even on low-energy days — consistency beats intensity.',
    detailMarkDone: 'Mark Complete',
    detailCompleted: 'Completed Today',
    detailPlusOne: '+1 Progress',
    detailUpcomingLock: 'Scheduled for an upcoming date',
    detailPastLock: 'Past date — read-only history',
    historyPreview: 'Past history — view only',
    daysLabel: 'days',
    // Habits tab
    habitsTitle: 'My Habits',
    habitsSub: 'Your routines & quick templates',
    habitsCountBadge: (n: number, _isGuest: boolean, limit: number) =>
      `${n}/${limit} active`,
    tabActive: 'Active',
    tabDiscover: 'Explore',
    tabArchived: 'Paused',
    noActiveHabits: 'No habits yet',
    noActiveHabitsSub: 'Tap + to add one, or pick a quick starter below.',
    noArchivedHabits: 'No paused habits',
    noArchivedHabitsSub: 'Paused habits step off Today while keeping every bit of your history safe.',
    tabDiscoverBlueprints: 'Blueprints',
    tabDiscoverPods: 'Micro-Pods',
    discoverTitle: 'Discover',
    discoverMainSub: 'Community routines & quiet 3–5 person focus pods',
    discoverPodsSub: 'Quiet check-in groups of 3–5 people — zero chat clutter, just gentle cheers.',
    podsGuestTitle: 'Join a quiet focus Micro-Pod',
    podsGuestBody: 'Sign in to create or join a 3–5 person pod and encourage teammates daily with 1 tap.',
    podsGuestBtn: 'Sign In to Join',
    podsCreateBtn: 'Create Pod',
    podsJoinPlaceholder: 'Invite code (e.g. KORA7B)...',
    podsJoinBtn: 'Join',
    podsMySection: 'Your Micro-Pods',
    podsOpenSection: 'Open Pods Looking for Members',
    podsEmptyTitle: 'No Micro-Pods joined yet',
    podsEmptySub: 'Create a pod from one of your habits or enter a friend’s invite code above.',
    podsSelectHabitTitle: 'Pick a habit for your Pod',
    podsSelectHabitSub: 'Max 5 members can share daily status and cheer each other silently.',
    podsNoHabitsHint: 'Create or add a habit first, then start a Micro-Pod for it.',
    podsMemberCount: (count: number, max: number) => `${count}/${max} members`,
    podsCodeLabel: 'Code',
    podsCodeCopied: (code: string) => `Copied invite code ${code}`,
    podsYouBadge: 'You',
    podsStatusDone: 'Done today',
    podsStatusRest: 'Rest day',
    podsStatusPending: 'Waiting',
    podsCheerSentToast: (name: string, emoji: string) => `Sent ${emoji} cheer to ${name}!`,
    podsAlreadyCheered: 'Already cheered today',
    podsReceivedCheers: (count: number) => `${count} cheer${count > 1 ? 's' : ''} received today`,
    podsJoinBtnAction: 'Join Pod',
    podsLeaveBtn: 'Leave',
    podsFullError: 'This pod already has 5 members.',
    podsNotFoundError: 'Invite code not found or pod is closed.',
    podsCreatedToast: (code: string) => `Micro-Pod created! Invite code: ${code}`,
    podsJoinedToast: 'Joined Micro-Pod!',
    podsLeftToast: 'Left Micro-Pod',
    podsTodayDoneCount: (done: number, total: number) => `${done}/${total} done today`,
    podsTodayShortBadge: (done: number, total: number) => `Pod ${done}/${total} done`,
    podsChallengeDay: (day: number, total: number) =>
      total > 0 ? `Day ${day}/${total}` : 'Daily rhythm',
    podsDailyOngoing: 'Daily ongoing',
    podsChallengeDaysOption: (n: number) => (n === 0 ? 'Daily' : `${n} days`),
    podsOpenLabel: 'Public (Open)',
    podsPrivateLabel: 'Invite-only',
    podsTitleLabel: 'Pod Name',
    podsTitlePlaceholder: 'e.g. Early Risers 6:30 AM...',
    podsDescLabel: 'Shared Goal (1 sentence)',
    podsDescPlaceholder: 'Optional motivating note for your pod...',
    podsDurationLabel: 'Challenge Duration',
    podsVisibilityLabel: 'Privacy',
    podsHabitPickLabel: 'Shared Habit',
    podsCreateSubmitBtn: 'Create Micro-Pod',
    podsStreakMetric: 'Pod Streak',
    podsChallengeMetric: 'Cycle',
    podsWeeklyMetric: '7d Rhythm',
    podsDetailOverviewTitle: 'Shared Rhythm Today',
    podsDetailMembersTitle: 'Teammates (7-Day Rhythm)',
    podsDetailActivityTitle: 'Today’s Encouragements',
    podsDetailNoActivity: 'Check in or send a gentle cheer to light up today’s circle.',
    podsDoneAt: (time: string) => `Done · ${time}`,
    podsNudgeBtn: 'Nudge',
    podsNudgedBtn: 'Nudged',
    podsNudgeSentToast: (name: string) => `Sent a gentle nudge 👋 to ${name}`,
    podsCheerNotifTitle: (sender: string, emoji: string, podTitle: string) =>
      emoji === '👋'
        ? `${sender} gently nudged you in "${podTitle}"`
        : `${sender} sent ${emoji} cheer in "${podTitle}"`,
    podsCheerNotifBody: (emoji: string, userName = '') =>
      emoji === '👋'
        ? userName.trim()
          ? `Hey ${userName.trim()}, your teammate is rooting for you to check in today!`
          : 'Your teammate is gently cheering you on to complete today’s step!'
        : userName.trim()
        ? `Keep shining, ${userName.trim()} — your steady rhythm inspires the whole pod!`
        : 'Keep going steady — your consistency keeps the pod energized!',
    podsViewDetailBtn: 'View Pod',
    podsInviteFriendsBtn: 'Copy Invite Code',
    podsHostBadge: 'Host',
    podsAutoHabitJoinedToast: (habitName: string) =>
      `Joined pod & added "${habitName}" to Today!`,
    podsBackToDiscover: 'Discover',
    podsTabMembers: 'Members',
    podsTabStats: 'Stats',
    podsStatsSectionTitle: '7-Day Group Insights',
    podsStatsTotalCheckins: '7d Check-ins',
    podsStatsPeakDay: 'Best Day',
    podsStatsAvgDaily: 'Daily Avg',
    podsStatsInteractions: 'Cheers & Notes',
    podsStatsTodayBreakdown: 'Today Status Split',
    podsStatsMemberCompareTitle: 'Member Consistency (7d)',
    podsShareReportBtn: 'Share',
    podsDownloadPngBtn: 'Save Card',
    podsDownloadCsvBtn: 'CSV',
    podsDownloadedToast: (filename: string) => `Downloaded ${filename}`,
    podsSharedCopiedToast: 'Copied pod summary to share',
    podsLeaderboardTitle: 'Standings & Members',
    podsRankBadge: (rank: number) => `#${rank}`,
    podsWeeklyMemberScore: (doneDays: number, pct: number) =>
      `${doneDays}/7d · ${pct}%`,
    podsYourRankBadge: (rank: number) => `Rank #${rank}`,
    accountPodsTitle: 'My Micro-Pods',
    accountPodsExploreBtn: 'Explore / New',
    accountPodsEmpty: 'Join or create a 3–5 person pod to stay steady together.',
    todayFilterAll: 'All',
    todayFilterPersonal: 'Personal',
    todayFilterPod: 'Pods',
    todayTabUpcoming: 'Schedule',
    todayTabDone: 'Done',
    todayViewTimeline: 'List',
    todayViewStack: 'Stack',
    filterStatusAll: 'All',
    filterStatusPending: 'To do',
    filterStatusDone: 'Done',
    stackSwipeDone: 'Done ✓',
    stackSwipeUndo: 'Undo ↺',
    stackSwipeLater: 'Next →',
    stackHint: 'Swipe right to complete · Swipe left for next',
    stackLockedHint: 'Locked until scheduled time · Use ← / → to browse cards',
    stackSwipeLockMsg: (hhmm: string) => `Opens at ${hhmm}`,
    discoverStackHint: 'Swipe right to apply · Swipe left for next blueprint',
    discoverStackApply: 'Apply ✓',
    overviewNextFocusTag: 'NEXT UP',
    overviewNextFocusAllDone: 'All set for today!',
    overviewNextFocusSub: (done: number, total: number) => `${done}/${total} habits completed`,
    overviewWeeklyTag: '7-DAY RHYTHM',
    overviewWeeklyAvg: (pct: number) => `${pct}% avg`,
    overviewWeeklyCheckins: (n: number) => `${n} check-ins`,
    stackCompleteBtn: 'Complete',
    stackCompletedBtn: 'Completed',
    stackLaterBtn: 'Later',
    podsDeleteBtn: 'Delete Pod',
    podsDeleteConfirmTitle: (title: string) => `Delete "${title}"?`,
    podsDeleteConfirmSub: 'All members will be removed from this group circle. Everyone’s personal habits and history stay safe.',
    podsConfirmDeleteBtn: 'Delete Pod',
    podsDeletedToast: 'Micro-Pod deleted',
    podsJoinConfirmTitle: 'Join this Micro-Pod?',
    podsJoinAutoHabitNote: (habitName: string) =>
      `Joining will add "${habitName}" to your Today schedule so you stay in sync with teammates.`,
    podsJoinMatchedHabitNote: (habitName: string) =>
      `Will link directly to your active habit "${habitName}".`,
    podsJoinConfirmBtn: 'Confirm & Join',
    podsJournalTitle: 'Daily Check-in Shares',
    podsJournalSub: 'Share a brief reflection or small win with your pod today.',
    podsJournalPlaceholder: 'Share a short win or tip today...',
    podsJournalSendBtn: 'Post',
    podsJournalEmpty: 'No check-in shares yet today — be the first to share a brief update!',
    podsJournalRateLimit: 'You have reached today’s gentle sharing limit for this pod.',
    podsJournalPostedToast: 'Shared with your pod!',
    accountInsightsTitle: 'Progress & Insights',
    accountInsightsSub: 'Streaks, monthly heatmap & consistency rate',
    discoverAdoptions: (n: number) => `${n} practicing`,
    discoverAdoptBtn: 'Apply',
    discoverAdoptedBadge: 'Added',
    discoverRefreshBtn: 'Refresh',
    discoverEmptyTitle: 'No community Blueprints in this topic yet',
    discoverEmptySub: 'Share one of your own habits as a Community Blueprint when creating or editing it.',
    discoverAuthorPrefix: 'By',
    discoverCloneHint: 'Review schedule & adjust times before saving',
    templateLibrary: 'Starter Library',
    templateLibrarySub: 'Tap to add to your schedule',
    addTemplate: 'Add',
    addedTemplate: 'Added',
    // Insights
    insightsTitle: 'Insights',
    insightsSub: 'Your check-ins over time',
    insightsEmpty: 'Finish your first check-in today to see trends here.',
    currentStreak: 'Current Streak',
    completionRate: 'Completion Rate',
    totalCheckins: 'Total Check-ins',
    bestHabit: 'Best Habit',
    consistencyPct: (p: number) => `${p}% consistency`,
    monthlyHeatmap: 'Monthly Consistency',
    tapSquare: 'Tap a square to inspect day',
    less: 'Less',
    more: 'More',
    habitBreakdown: 'Habit Consistency',
    dayCompleted: 'Completed',
    dayDoneShort: 'Done',
    dayMissed: 'Missed',
    openInToday: 'Open in Today View',
    // Notifications
    notifTitle: 'Notifications',
    notifSub: 'Reminders & streak moments',
    notifMarkAll: 'Mark all read',
    notifClear: 'Clear',
    notifEmpty: 'All clear here',
    notifEmptySub: 'Reminders and streak moments will show up here.',
    notifWelcomeTitle: (name: string) =>
      name ? `Welcome, ${name}!` : 'Welcome to Kora!',
    notifWelcomeBody: (count: number) =>
      count > 0
        ? `You picked ${count} habits. Do your first check-in today to spark your streak!`
        : 'Add your first habit whenever you are ready — one small win starts the chain.',
    notifReminderSetTitle: 'Daily reminder is on',
    notifReminderSetBody: (time: string) =>
      `We will nudge you at ${time} each day.`,
    notifFullDayTitle: (name = '') =>
      name.trim() ? `100% locked in today, ${name.trim()}!` : '100% locked in today!',
    notifFullDayBody: (s: number, name = '') =>
      name.trim()
        ? `${name.trim()}, you cared for every habit on your list today. ${s}-day streak and counting — rest well tonight!`
        : `You chose discipline over excuses today. ${s}-day streak and counting!`,
    notifStreakTitle: (s: number, name = '') =>
      name.trim() ? `${name.trim()}, ${s} days of showing up!` : `${s} days of showing up!`,
    notifStreakBody: (habitName: string, userName = '') =>
      userName.trim()
        ? `Proud of you, ${userName.trim()} — you completed "${habitName}" today. Keep that calm momentum alive!`
        : `You pushed through "${habitName}" today. Keep that momentum alive tomorrow!`,
    // Onboarding Stepper
    stepOf: (cur: number, total: number) => `Step ${cur} of ${total}`,
    onbSkip: 'Skip',
    onbBack: 'Back',
    onbNext: 'Continue',
    onbFinish: 'Start My Rhythm',
    onbStep1Title: 'Welcome to Kora',
    onbStep1Sub: '1% better every day — start tiny, stay disciplined.',
    onbNameLabel: 'What should we call you?',
    onbNamePlaceholder: 'Your name (e.g. Alex)',
    onbGoalLabel: 'What matters most right now?',
    goalHealth: 'Health & Energy',
    goalHealthSub: 'Water, sleep, movement',
    goalFocus: 'Focus & Work',
    goalFocusSub: 'Deep work, daily priorities',
    goalMindfulness: 'Calm & Mind',
    goalMindfulnessSub: 'Meditation, reading, gratitude',
    goalBalance: 'Daily Balance',
    goalBalanceSub: 'A steady mix across the day',
    onbStep2Title: 'Pick your check-in time',
    onbStep2Sub: 'When should we nudge you each day?',
    onbMorningSlot: 'Early Bird',
    onbStandardSlot: 'Morning Flow',
    onbMiddaySlot: 'Midday Check',
    onbEveningSlot: 'Evening Wrap',
    onbCustomTime: 'Or set your own time (HH:MM)',
    onbStep3Title: 'Start with 1–3 core habits',
    onbStep3Sub: 'Max 3 habits keeps focus sharp. Graduate one to unlock a new slot.',
    onbSelectedCount: (n: number) => `${n}/3 selected`,
    onbStep4Title: 'All set!',
    onbStep4Sub: 'Everything stays on your device — jump right in.',
    onbSummaryProfile: 'Profile',
    onbSummaryGoal: 'Primary Focus',
    onbSummaryReminder: 'Daily Reminder',
    onbSummaryHabits: 'Starting Habits',
    onbBlankStart: 'Starting fresh (add habits anytime)',
    // Account & Settings
    accountTitle: 'Account',
    accountSub: 'Your personal profile & habit rhythm',
    accountStatsHabits: 'Habits',
    accountStatsStreak: 'Streak',
    accountStatsRate: '30d Rate',
    accountRhythmLabel: 'rhythm',
    accountGuestLabel: 'Guest Mode',
    accountSettingsBtn: 'App Settings',
    accountSettingsSub: 'Theme, reminders, language & backup',
    editProfileBtn: 'Edit Profile',
    editProfileTitle: 'Edit Profile',
    profileAvatarLabel: 'Avatar',
    avatarUploadBtn: 'Upload Photo',
    avatarUseGoogleBtn: 'Use Google Photo',
    avatarPresetsLabel: 'Sample Avatars',
    profileBioLabel: 'Short Bio',
    profileBioPlaceholder: 'A calming note about your goal...',
    profileDefaultBio: 'Building small, steady habits one calm day at a time.',
    settingsGroupGeneral: 'General & Appearance',
    settingsGroupReminders: 'Reminders & Calendar',
    settingsGroupData: 'Data & System',
    authVisualBadge: 'Small steps, lasting rhythm',
    authVisualTitle: 'Start your calm journey',
    authVisualSub: 'Build consistent daily habits without clutter or noise.',
    authVisualStep1: 'Sign in or create account',
    authVisualStep2: 'Sync your habits across devices',
    authVisualStep3: 'Keep your streak protected',
    backToAccount: 'Account',
    settingsTitle: 'Settings',
    settingsSub: 'Theme, reminders & your data',
    profileHeader: 'Profile',
    profileName: 'Display Name',
    profileNamePlaceholder: 'Enter your name...',
    profileGoal: 'Primary Focus',
    saveProfile: 'Save',
    language: 'Language',
    languageSub: 'App display language',
    themeLabel: 'Appearance',
    themeSub: 'Follow device or choose light/dark',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    colorThemeLabel: 'Color Theme',
    colorThemeSub: 'Pick a palette that matches your mood',
    colorThemeApricot: 'Apricot',
    colorThemeEmerald: 'Emerald',
    colorThemeLavender: 'Lavender',
    darkMode: 'Dark Mode',
    darkModeSub: 'Easier on the eyes at night',
    liquidGlass: 'Liquid Glass',
    liquidGlassSub: 'Soft frosted cards & glow',
    haptics: 'Haptics',
    hapticsSub: 'Gentle tap feedback on check-in',
    reminder: 'Daily Reminder',
    reminderSub: 'Main check-in time',
    dataHeader: 'Your Data',
    exportBackup: 'Export JSON Backup',
    exportBackupSub: 'Download habits & check-in history',
    importBackup: 'Import JSON Backup',
    importBackupSub: 'Restore from a backup file',
    replayOnboarding: 'Replay Intro',
    replayOnboardingSub: 'Open the starter setup again',
    clearAllData: 'Clear All Data',
    clearAllDataSub: 'Erase habits, logs & profile on this device',
    exportBtn: 'Export',
    importBtn: 'Import',
    openBtn: 'Open',
    clearBtn: 'Clear',
    backupModalTitle: 'Backup & Restore JSON',
    backupExportTab: 'Export',
    backupImportTab: 'Import',
    backupCopyHint: 'Copy this JSON or download it as a file to keep your data safe.',
    backupDownloadBtn: 'Download .json File',
    backupCopyBtn: 'Copy JSON',
    backupImportHint: 'Paste your Kora JSON backup below to restore your habits and logs.',
    backupImportPlaceholder: '{ "app": "kora", ... }',
    backupImportAction: 'Restore Data',
    clearConfirmTitle: 'Clear all Kora data?',
    clearConfirmSub: 'This will permanently delete all your habits, check-in history, and notifications on this device.',
    pwaInstallTitle: 'Install Kora App',
    pwaInstallSub: 'Add Kora to your home screen for quick 1-tap check-ins',
    pwaInstallIosSub: 'Tap Share in Safari, then choose "Add to Home Screen"',
    pwaInstallInstalledSub: 'Running in installed app mode',
    pwaInstallBtn: 'Install',
    pwaInstalledBadge: 'Installed',
    pwaIosHintToast: 'In Safari, tap Share -> Add to Home Screen',
    pwaBrowserMenuHintToast: 'Open your browser menu -> "Install App" or "Add to Home Screen"',
    cancelBtn: 'Cancel',
    confirmClearBtn: 'Yes, Clear Everything',
    // Editor
    newHabit: 'New Habit',
    habitNamePlaceholder: 'Habit name...',
    pickerTitle: 'Color & Icon',
    pickerTabIcons: 'Icons',
    pickerTabEmoji: 'Emoji',
    pickerCustomColor: 'Custom',
    pickerEmojiLabel: 'Pick or type browser emoji',
    pickerEmojiPlaceholder: 'Type or paste emoji (Win + .)',
    pickerEmojiHint: 'Tip: Press Win + . (Windows) or Ctrl+Cmd+Space (Mac) for the system emoji picker.',
    pickerDoneBtn: 'Save & Close',
    pickerCloseBtn: 'Close',
    lblGoalType: 'Goal Type',
    simpleCheckin: 'Mark Done',
    counterTarget: 'Count',
    lblTarget: 'Daily Target',
    lblUnit: 'Unit',
    lblTime: 'Time (HH:MM)',
    suggestedHabitTimes: 'Suggested times',
    invalidTimeFormat: 'Use HH:MM format (e.g. 14:30)',
    timeOutOfPeriod: (period: string, start: string, end: string) =>
      `${period} time must be between ${start} and ${end}`,
    lblDuration: 'Duration (min)',
    lblTimeOfDay: 'Time of Day',
    lblDistributeEvenly: 'Split evenly across the day',
    lblDistributeSub: 'Break all-day habit into timed checkpoints',
    lblWindowStart: 'From (HH:MM)',
    lblWindowEnd: 'To (HH:MM)',
    lblSlotCount: 'Checkpoints',
    lblPreviewSlots: 'Scheduled checkpoints',
    dailySlotProgress: (value: number, target: number, unit?: string) =>
      `${value}/${target} ${unit ?? 'checkpoints'} for the day`,
    recordSlotsOnTimeline: 'Record each checkpoint on the daily timeline.',
    unassignedSlotProgress: (value: number) => `Previously logged without a time: ${value}`,
    lblHabitReminder: 'Remind at scheduled times',
    lblHabitReminderSub: 'Alert when each checkpoint is due',
    notificationsLabel: 'Timed Reminders',
    notificationsSub: 'Alert when each habit slot is due',
    nextReminderPrefix: 'Next',
    noUpcomingReminder: 'No more reminders today',
    testReminderBtn: 'Test',
    notifDueTitle: (name: string, userName = '') =>
      userName.trim() ? `Hey ${userName.trim()}, time for ${name}` : `Gentle nudge: ${name}`,
    notifDueBody: (slot: string, detail: string, userName = '') =>
      userName.trim()
        ? `It's ${slot}${detail ? ` · ${detail}` : ''}. Take a calm moment for yourself, ${userName.trim()} — one small step keeps your rhythm glowing.`
        : `Scheduled at ${slot}${detail ? ` · ${detail}` : ''}. Take a gentle moment for yourself today — you've got this!`,
    notifMissedTitle: (name: string, userName = '') =>
      userName.trim() ? `${userName.trim()}, still time for ${name} today` : `Gentle check-in: ${name}`,
    notifMissedBody: (slot: string, detail: string, userName = '') =>
      userName.trim()
        ? `Passed ${slot}${detail ? ` · ${detail}` : ''} — no pressure at all, ${userName.trim()}. Even a lighter version today counts!`
        : `Passed ${slot}${detail ? ` · ${detail}` : ''} — no rush, there's still time today for a gentle step!`,
    notifTestTitle: (habitName: string, userName = '') =>
      userName.trim()
        ? `${userName.trim()}, gentle check-in for "${habitName}"`
        : `Gentle check-in for "${habitName}"`,
    notifTestBody: (slot: string, detail: string, userName = '') =>
      userName.trim()
        ? `This is a test reminder for ${slot}${detail ? ` (${detail})` : ''}. Whenever life gets busy, ${userName.trim()}, I'll gently nudge you to care for yourself.`
        : `This is a test reminder for ${slot}${detail ? ` (${detail})` : ''}. When your scheduled time arrives, I'll gently remind you right here.`,
    notifTestEmptyTitle: (userName = '') =>
      userName.trim() ? `Always here to nudge you, ${userName.trim()}` : 'Always here to remind you kindly',
    notifTestEmptyBody: (time: string, userName = '') =>
      userName.trim()
        ? `Each day at ${time}, I'll check in calmly so you never lose your rhythm, ${userName.trim()}. Add a habit whenever you feel ready!`
        : `Each day at ${time}, I'll check in calmly so you stay on track. Add your first habit anytime you're ready!`,
    toastDueReminder: (name: string, slot: string, userName = '') =>
      userName.trim()
        ? `${userName.trim()} (${slot}): take a moment for "${name}"`
        : `Time (${slot}): take a moment for "${name}"`,
    toastTestReminder: (habitName = '', userName = '') =>
      habitName
        ? userName.trim()
          ? `Sent a caring test reminder for "${habitName}", ${userName.trim()} — check the bell!`
          : `Sent a test reminder for "${habitName}" — check the bell!`
        : userName.trim()
        ? `Sent a test check-in to your notifications, ${userName.trim()}!`
        : 'Sent a test check-in to your notifications!',
    toastMissedReminders: (count: number, firstName: string, firstSlot: string) =>
      count === 1
        ? `Catch-up (${firstSlot}): ${firstName}`
        : `You have ${count} due reminders from earlier today`,
    exportCalendarBtn: 'Calendar (.ics)',
    exportCalendarSub: 'Add reminders to Google or Apple Calendar',
    toastCalendarExported: (count: number) =>
      `Exported ${count} reminder${count > 1 ? 's' : ''} to kora-reminders.ics`,
    toastCalendarEmpty: 'No active timed habit reminders to export',
    toastNotifOn: 'Timed reminders enabled',
    toastNotifOff: 'Timed reminders paused',
    lblFrequency: 'Frequency',
    everyDay: 'Every day',
    daysPerWk: (n: number) => `${n} days/wk`,
    lblNote: 'Note / Why',
    notePlaceholder: 'Optional personal reminder...',
    lblNoteCommunity: 'Tip or why this habit works',
    noteCommunityPlaceholder: 'Tip or reason this habit works for you...',
    lblVisibility: 'Visibility',
    visibilityPrivate: 'Private',
    visibilityCommunity: 'Share to Community',
    visibilityPrivateSub: 'Only visible to you on this device.',
    visibilityCommunitySub: 'Ready to publish as a Community Blueprint & Micro-Pod.',
    guestBadge: (count: number, limit: number) => `Guest Mode · ${count}/${limit} habits`,
    guestSyncCta: 'Sign In / Sign Up',
    guestAccountPromptBody: 'Sign in or create an account to keep your habits across devices and join the community.',
    promptMilestoneHabitsTitle: 'Great momentum — 3 habits set!',
    promptMilestoneHabitsBody: 'Create an account or sign in to keep your habits across devices and unlock unlimited tracking.',
    promptMilestoneDaysTitle: '3-day streak unlocked!',
    promptMilestoneDaysBody: 'Sign in to keep your streak safe across devices.',
    promptLimitTitle: 'Guest limit reached (5 habits)',
    promptLimitBody: 'You can create up to 5 active habits in Guest Mode. Sign in for free to unlock unlimited habits.',
    promptLimitTip: 'Or tap "Not now" and pause an older habit in the Habits tab.',
    promptCommunityTitle: 'Ready to share with the community',
    promptCommunityBody: 'Sign in to publish this habit as a Blueprint and join calm 3–5 person Micro-Pods.',
    promptLocalStats: (habits: number, streak: number) =>
      `On this device: ${habits} habits · ${streak}-day streak`,
    promptPrimaryCta: 'Continue with Google',
    promptNotNow: 'Not now',
    authScreenTitleSignIn: 'Sign in to Kora',
    authScreenTitleSignUp: 'Create your Kora account',
    authScreenSubSignIn: 'Pick up right where you left off across all your devices.',
    authScreenSubSignUp: 'Start fresh or carry over every habit and streak you built on this device.',
    authNamePlaceholder: 'Your display name (optional)...',
    authOrDivider: 'or',
    authLocalKeepNote: 'New accounts carry over your current guest habits. Existing accounts let you load your cloud data cleanly or merge without duplicates.',
    authOrEmailToggle: 'Or sign in / create account with Email',
    authSignInTab: 'Sign In',
    authSignUpTab: 'Sign Up',
    authEmailPlaceholder: 'Email address...',
    authPasswordPlaceholder: 'Password (min 6 chars)...',
    authSubmitSignIn: 'Sign In',
    authSubmitSignUp: 'Create Account',
    authCheckEmailNotice: (email: string) =>
      `Sent a confirmation link to ${email}. Confirm your inbox, then sign in to sync!`,
    cloudSyncedBadge: (email: string) => `Cloud Synced · ${email}`,
    cloudSyncNowBtn: 'Sync Now',
    cloudSyncingBtn: 'Syncing...',
    cloudSignOutBtn: 'Sign Out',
    toastCloudSynced: (count: number, userName = '') =>
      userName.trim()
        ? `Backed up ${count} habits & your progress safely to the cloud, ${userName.trim()}!`
        : `Successfully synced ${count} habits and progress to the cloud!`,
    toastCloudSignedOut: 'Signed out — returned to a clean Guest session on this device',
    syncChoiceTitle: 'Account already has cloud data',
    syncChoiceBody: (remoteName: string, remoteCount: number, guestCount: number) =>
      `${remoteName ? `"${remoteName}"` : 'This account'} already has ${remoteCount} habit${remoteCount === 1 ? '' : 's'} saved on the cloud, and you also have ${guestCount} guest habit${guestCount === 1 ? '' : 's'} on this device.`,
    syncChoiceUseCloudBtn: (remoteCount: number) =>
      `Load cloud account only (${remoteCount} habits)`,
    syncChoiceUseCloudSub: 'Recommended — keeps your account clean with no duplicates or old drafts',
    syncChoiceMergeBtn: (guestCount: number) =>
      `Merge ${guestCount} guest habit${guestCount === 1 ? '' : 's'} in`,
    syncChoiceMergeSub: 'Automatically skips duplicate habit names or templates',
    webPushTitle: 'Background Web Push',
    webPushSubActive: 'Active — reminds you on time even when the tab is closed',
    webPushSubReady: 'Turn on to receive timed reminders even when you close Kora',
    webPushSubDenied: 'Blocked by browser — allow notifications in site settings',
    webPushEnableBtn: 'Enable Push',
    webPushDisableBtn: 'Turn Off',
    webPushTestBtn: 'Test Push',
    toastWebPushOn: (userName = '') =>
      userName.trim()
        ? `Background reminders enabled for ${userName.trim()}!`
        : 'Background reminders enabled!',
    toastWebPushOff: 'Background reminders turned off',
    toastWebPushSent: 'Sent background Web Push — check your device notification!',
    toastWebPushDenied: 'Please allow notification permission in your browser settings',
    toastSyncPhase2: 'Syncing with Supabase...',
    saveHabit: 'Save Habit',
    // Celebrations, Caring Prompts & Toasts
    cheers: (name = '') => {
      const n = name.trim();
      return n
        ? [
            `Way to go, ${n}!`,
            `Great rhythm, ${n}!`,
            `Nailed it, ${n}!`,
            `Strong step, ${n}!`,
          ]
        : [
            'Way to go!',
            'Great rhythm!',
            'Nailed it!',
            'One step stronger!',
          ];
    },
    habitDoneLine: (habitName: string) => `Completed ${habitName}`,
    habitPlusOneBadge: (streak: number) =>
      streak > 0 ? `+1 · ${streak}d streak` : '+1 check-in',
    habitContinueBtn: 'Continue',
    streakBadgeFull: 'FULL DAY COMPLETE',
    streakBadgeExt: 'STREAK KEPT ALIVE',
    fullDayHeadline: (name = '') =>
      name.trim() ? `100% today, ${name.trim()}!` : '100% complete today!',
    streakHeadline: (s: number, name = '') =>
      name.trim() ? `${name.trim()}, ${s}-day streak!` : `${s}-day streak!`,
    streakSubFull: (_name = '') => 'Every habit checked off today.',
    streakSubExt: (habitName: string, _userName = '') =>
      `Kept "${habitName}" going strong.`,
    streakCta: 'Keep the rhythm!',
    deleteConfirmTitle: (habitName: string, userName = '') =>
      userName.trim()
        ? `${userName.trim()}, really let go of "${habitName}"?`
        : `Really delete "${habitName}"?`,
    deleteConfirmWithStreak: (streak: number, userName = '') =>
      userName.trim()
        ? `You've cared for a ${streak}-day streak here, ${userName.trim()}. Deleting erases every milestone you've built. Could we just pause it for a while instead?`
        : `You've built a ${streak}-day streak here. Deleting erases every milestone permanently. Want to just pause it instead?`,
    deleteConfirmNoStreak: (userName = '') =>
      userName.trim()
        ? `Every habit starts small, ${userName.trim()}. Even on tough weeks, pausing or scaling down keeps your rhythm alive without losing what you started.`
        : 'Every habit starts small. If this season is busy, pausing keeps your history safe instead of erasing it.',
    deleteKeepBtn: 'Keep it, I will continue',
    deletePauseInsteadBtn: 'Just pause it for now',
    deleteConfirmFinalBtn: 'Delete permanently',
    restCheckinTitle: (userName = '') =>
      userName.trim()
        ? `Taking a breather today, ${userName.trim()}?`
        : 'Need a gentle rest day today?',
    restCheckinSub: 'Rest is part of staying consistent for the long run. How are you feeling today?',
    restReasons: [
      {
        id: 'tired',
        label: 'Feeling tired',
        reply: (habitName: string, userName = '') =>
          userName.trim()
            ? `Listen to your body, ${userName.trim()}. Get some rest — your streak for "${habitName}" stays safely protected until tomorrow.`
            : `Listen to your body and recharge. Your "${habitName}" streak stays safe until tomorrow.`,
      },
      {
        id: 'busy',
        label: 'Packed schedule',
        reply: (habitName: string, userName = '') =>
          userName.trim()
            ? `Busy days happen to everyone, ${userName.trim()}. Taking a rest day protects "${habitName}" without any guilt.`
            : `Busy days happen. Taking a rest day protects "${habitName}" without guilt.`,
      },
      {
        id: 'recharge',
        label: 'Planned recovery',
        reply: (habitName: string, userName = '') =>
          userName.trim()
            ? `Smart pacing, ${userName.trim()}! Rest well today and come back refreshed for "${habitName}".`
            : `Smart pacing! Rest well today and come back refreshed for "${habitName}".`,
      },
      {
        id: 'mood',
        label: 'Low energy / mood',
        reply: (habitName: string, userName = '') =>
          userName.trim()
            ? `Be gentle with yourself today, ${userName.trim()}. "${habitName}" will wait calmly for you tomorrow.`
            : `Be gentle with yourself today. "${habitName}" will wait calmly for you tomorrow.`,
      },
    ],
    restConfirmBtn: 'Take Rest Day (Keep Streak)',
    restPushThroughBtn: 'Actually, I will try a little',
    quickCompletion: (name: string) => `Completed: ${name}`,
    undoCompletion: 'Undo',
    completeHabitLabel: (name: string) => `Complete ${name}`,
    uncheckHabitLabel: (name: string) => `Uncheck ${name}`,
    incrementHabitLabel: (name: string) => `Add one step to ${name}`,
    resumeHabitLabel: (name: string) => `Remove rest day for ${name}`,
    habitOptionsLabel: (name: string) => `Options for ${name}`,
    habitNotDue: 'Not due yet',
    habitOpensAt: (time: string) => `Available at ${time}`,
    toastRest: (habitName = '', userName = '') =>
      userName.trim()
        ? `Rest well, ${userName.trim()} — "${habitName}" streak is safe`
        : 'Marked as Rest Day — streak protected',
    toastRestOff: (habitName = '', userName = '') =>
      userName.trim()
        ? `Welcome back, ${userName.trim()}! "${habitName}" is active today`
        : 'Rest Day removed',
    toastDeleted: (habitName = '', userName = '') =>
      userName.trim()
        ? `Removed "${habitName}", ${userName.trim()}. Wishing you steady rhythms ahead`
        : 'Habit deleted',
    toastArchived: (habitName = '', userName = '') =>
      userName.trim()
        ? `${userName.trim()}, "${habitName}" is paused — your history is kept safe`
        : 'Habit paused — history kept safe',
    toastRestored: (habitName = '', userName = '') =>
      userName.trim()
        ? `Welcome back to "${habitName}", ${userName.trim()}!`
        : 'Habit resumed',
    toastUpdated: 'Habit updated',
    toastCreated: (habitName = '', userName = '') =>
      userName.trim()
        ? `Added "${habitName}" — rooting for you, ${userName.trim()}!`
        : 'Habit created',
    toastProfileSaved: 'Profile updated',
    toastBackupExported: 'Backup downloaded',
    toastBackupCopied: 'Backup JSON copied',
    toastBackupImported: 'Backup restored successfully',
    toastBackupInvalid: 'Invalid backup JSON format',
    toastCleared: 'All data cleared',
    toastFuture: 'Upcoming date — preview only',
    toastPast: 'Past date — read-only history',
    toastSessionExpired: 'Session expired — please sign in again to continue',
    // Focus Timer & Milestones
    focusTimerBtn: 'Focus Timer',
    focusTimerBtnShort: (mins: number) => `Focus · ${mins}m`,
    focusTimerActiveTag: 'FOCUSING',
    focusTimerPausedTag: 'PAUSED',
    focusTimerReadyTag: 'READY',
    focusTimerStart: 'Start Session',
    focusTimerPause: 'Pause',
    focusTimerResume: 'Resume',
    focusTimerPlusMin: '+1 min',
    focusTimerFinishNow: 'Finish & Check In',
    focusTimerMinutesPick: (mins: number) => `${mins}m`,
    milestonesSectionTitle: 'Milestones',
    milestonesProgressPill: (unlocked: number, total: number) => `${unlocked}/${total}`,
    milestonesUnlockedBadge: 'UNLOCKED',
    milestonesLockedBadge: 'IN PROGRESS',
    milestonesClose: 'Close',
    milestoneFirstTitle: 'First Spark',
    milestoneFirstDesc: 'Complete your very first habit check-in.',
    milestoneStreak3Title: '3-Day Rhythm',
    milestoneStreak3Desc: 'Hold an overall streak for 3 days straight.',
    milestoneStreak7Title: '7-Day Discipline',
    milestoneStreak7Desc: 'Keep your daily momentum alive for a full week.',
    milestoneStreak21Title: '21-Day Steadfast',
    milestoneStreak21Desc: 'Build lasting consistency across 21 consecutive days.',
    milestoneCheckins100Title: '100 Reps Club',
    milestoneCheckins100Desc: 'Reach 100 total completed check-ins across Kora.',
    milestoneFullDayTitle: '100% Day',
    milestoneFullDayDesc: 'Complete every scheduled habit in a single day.',
    milestonePodTitle: 'Team Player',
    milestonePodDesc: 'Create or join a habit pod to grow together.',
    milestoneUnitDays: 'DAYS',
    milestoneUnitReps: 'REPS',
    milestoneUnitDay: 'DAY',
    milestoneUnitPod: 'POD',
    badgeUnlockHeadline: 'New Badge unlocked!',
    badgeUnlockSub: (name = '') =>
      name.trim()
        ? `Keep showing up, ${name.trim()} — every day adds up.`
        : 'Every consistent step adds up. Keep going!',
    badgeUnlockViewBtn: 'View Badge',
    badgeUnlockHomeBtn: 'Back to Home',
    badgeEarnedLabel: (dateStr: string) => `EARNED: ${dateStr.toUpperCase()}`,
    badgeLockedProgress: (cur: number, target: number) => `PROGRESS: ${cur} / ${target}`,
    badgeSheetOkBtn: 'Ok',
    streakDetailTitle: 'Streak Details',
    streakDetailSub: 'Your daily momentum & habit chains',
    streakActiveDaysLabel: 'Current Streak',
    streakBestRecordLabel: 'Best Record',
    streak7DayChainTitle: '7-Day Rhythm',
    streak30DayMapTitle: 'Last 30 Days',
    streakPerHabitTitle: 'Habit Streaks',
    streakKeepAliveCopy: 'Show up tomorrow to keep the flame alive.',
    milestonesSeeAllBtn: 'See all',
    milestonesPageTitle: 'Badge Collection',
    milestonesPageSub: 'Unlock badges across rhythm, streaks, and consistency',
    milestonesSummaryUnlocked: (u: number, t: number) => `${u} of ${t} unlocked`,
    milestoneCatStart: 'Starting & Rhythm',
    milestoneCatStreak: 'Discipline Streaks',
    milestoneCatVolume: 'Volume & Community',
    milestoneArchitectTitle: 'Habit Builder',
    milestoneArchitectDesc: 'Keep 3 or more active habits in your routine.',
    milestoneFullDays5Title: '5 Golden Days',
    milestoneFullDays5Desc: 'Reach 100% completion across 5 separate days.',
    milestoneStreak14Title: '14-Day Momentum',
    milestoneStreak14Desc: 'Stay unbroken for two full weeks in a row.',
    milestoneStreak30Title: '30-Day Mastery',
    milestoneStreak30Desc: 'Hold an unstoppable streak for 30 consecutive days.',
    milestoneCheckins30Title: '30 Reps Strong',
    milestoneCheckins30Desc: 'Log 30 total completed habit check-ins on Kora.',
    milestoneUnitHabits: 'HABITS',
    // Retention Suite: Streak Shield, Low-Energy 2-Min Mode, Micro Check-in, Ritual Stack, Weekly Story, Pod Weekly Goal
    shieldPillCount: (count: number, max: number) => `${count}/${max} Shields`,
    shieldSectionTitle: 'Streak Shield',
    shieldSectionSub: 'Earn 1 shield per 7-day streak (max 2) to protect one missed day.',
    shieldProtectBannerTitle: 'Yesterday slipped past?',
    shieldProtectBannerBody: (count: number) =>
      `Use 1 Streak Shield (${count} left) to preserve your streak instead of starting over.`,
    shieldProtectCta: 'Protect streak',
    shieldProtectedDayPill: 'Shielded',
    shieldActivatedToast: (name: string) =>
      name.trim()
        ? `Shield activated, ${name.trim()} — your streak is safe.`
        : 'Streak Shield activated — your streak stayed intact.',
    shieldEarnedNotifTitle: 'Streak Shield earned!',
    shieldEarnedNotifBody: (streak: number) =>
      `You reached a ${streak}-day streak and earned +1 Streak Shield.`,
    liteModeTitle: '2-Minute Light Mode',
    liteModeDesc: 'Keep the rhythm alive with a tiny 2-minute step today.',
    liteModeCta: 'Finish 2-min light step',
    liteModeQuickAction: '2-min light step',
    liteModeBadge: '2m Lite',
    liteLabelField: '2-minute minimal step (optional)',
    liteLabelPlaceholder: 'e.g. Read just 2 pages to keep momentum',
    liteCompletedToast: (habit: string, name: string) =>
      name.trim()
        ? `Gentle win on "${habit}", ${name.trim()} — momentum kept!`
        : `Gentle win on "${habit}" — your rhythm stayed alive!`,
    moodCheckinPrompt: 'How did that feel?',
    moodEnergized: 'Energized',
    moodCalm: 'Calm',
    moodTired: 'Low energy',
    moodNotePlaceholder: 'Add 1 short line (optional)...',
    moodSavedToast: 'Reflection saved to your rhythm log.',
    moodInsightTitle: 'Mood & Rhythm Reflections',
    moodInsightEmpty: 'Tap a feeling after completing a habit to see what boosts your consistency.',
    moodInsightBestHabit: (habit: string, pct: number) =>
      `Best lift: "${habit}" correlates with ${pct}% daily completion on reflection days.`,
    moodInsightAvgLine: (energizedPct: number, calmPct: number, count: number) =>
      `${count} reflections · Calm/Energized days average ${Math.max(energizedPct, calmPct)}% completion.`,
    stackAfterLabel: 'Habit stack anchor (optional)',
    stackAfterNone: 'Standalone schedule',
    ritualLaunchBtn: (count: number, mins: number) =>
      `Start ritual flow · ${count} habits (~${mins}m)`,
    ritualTitle: 'Guided Ritual Flow',
    ritualStepLabel: (step: number, total: number) => `Step ${step} of ${total}`,
    ritualCompleteAndNext: 'Complete & Next',
    ritualCompleteLast: 'Finish Ritual',
    ritualSkipStep: 'Skip for later',
    ritualFinishedTitle: 'Ritual complete!',
    ritualFinishedSub: (count: number) => `You flowed through ${count} habits smoothly.`,
    weeklyStoryBtn: 'Weekly Story',
    weeklyStoryTitle: 'Your Weekly Story',
    weeklyStorySub: '7-day highlight reel',
    weeklyStorySlide1Title: '7-Day Rhythm',
    weeklyStorySlide1Lead: (pct: number, checkins: number) =>
      `${pct}% average across ${checkins} completed check-ins this week.`,
    weeklyStorySlide2Title: 'Focus & Top Habit',
    weeklyStorySlide2Minutes: (mins: number) => `${mins} focused mins invested`,
    weeklyStorySlide3Title: 'Badges & Next Week',
    weeklyStorySlide3Msg: (name: string) =>
      name.trim()
        ? `Keep showing up kindly, ${name.trim()} — every small step compounds.`
        : 'Keep showing up kindly — every small step compounds.',
    weeklyStoryDownloadBtn: 'Save PNG Card',
    weeklyStoryShareBtn: 'Share Story',
    weeklyStoryDownloaded: 'Weekly Story PNG downloaded.',
    podWeeklyGoalTitle: 'Weekly Pod Challenge',
    podWeeklyGoalSub: (pct: number, targetPct: number) =>
      `${pct}% / ${targetPct}% group weekly check-in target`,
    podNudgeBtn: 'Nudge',
    podNudgedPill: 'Warm nudge sent',
    podNudgeToast: (member: string) => `Sent gentle warmth to ${member}.`,
    // Atomic Habits & Autonomy
    onbMaxLimitToast: 'Start with up to 3 core habits so each one truly sticks!',
    benefitLabel: 'What you gain (Real Impact)',
    benefitPlaceholder: 'e.g. Clearer mind, deeper sleep, steady energy',
    benefitCardTitle: 'Real Value for You',
    compounding30dMins: (mins: number) =>
      `30-day compounding: +${mins} mins (${(mins / 60).toFixed(1)} hrs) invested in yourself`,
    compounding30dReps: (reps: number, unit: string) =>
      `30-day compounding: +${reps} ${unit} built effortlessly`,
    atomicIdentityCue: 'Every check-in is a vote for your disciplined, healthier self.',
    activeLimitTitle: '3/3 Core Focus Slots Full',
    activeLimitBody:
      'Atomic focus works best with 3 active habits at once. Graduate one through the 7-day Autonomy Challenge or pause one to open a fresh slot.',
    activeLimitCta: 'Manage My Habits',
    tabMastered: 'Mastered',
    noMasteredHabits: 'No graduated habits yet',
    noMasteredHabitsSub:
      'Once a habit feels natural, run a 7-day reminder-free Autonomy Challenge to graduate it and free a new slot.',
    autonomySectionTitle: 'Autonomy Challenge (No Reminders)',
    autonomyBuildingDesc:
      'Ready to test if this habit sticks without app nudges? Turn off reminders for 7 days and rely on yourself.',
    autonomyStartBtn: 'Silence Reminders · 7-Day Autonomy',
    autonomyActiveProgress: (done: number, target: number) =>
      `Reminder-free autonomy: ${done}/${target} days`,
    autonomyReadyGraduate:
      'You proved this habit runs naturally! Graduate it now to open 1 new focus slot.',
    autonomyGraduateBtn: 'Mark as Formed (Free 1 Slot)',
    autonomyMasteredTitle: 'Formed Habit (Mastered)',
    autonomyMasteredDesc:
      'This habit is now yours — reminders off and it no longer occupies one of your 3 active slots.',
    autonomyReactivateBtn: 'Bring Back to Active',
    autonomyBadgeShort: (d: number, t: number) => `Solo ${d}/${t}d`,
    masteredBadgePill: 'Formed',
    toastAutonomyStarted: (name: string) =>
      `Reminders paused for "${name}" — 7-day Autonomy Challenge begun!`,
    toastGraduated: (name: string, userName = '') =>
      userName.trim()
        ? `"${name}" is officially part of you, ${userName.trim()}! A new habit slot is now open.`
        : `"${name}" graduated! A new habit slot is now open.`,
    toastReactivated: (name: string) => `Moved "${name}" back to Active habits.`,
    notifSoundLabel: 'Kora Notification Chime',
    notifSoundSub: 'Gentle signature chime for reminders only (silent during app taps)',
    notifSoundTestBtn: 'Preview',
    toastNotifSoundOn: 'Kora notification chime enabled',
    toastNotifSoundOff: 'Notification chime muted',
    soundKalimbaLabel: 'Kalimba · 3 notes',
    soundDewdropLabel: 'Dewdrop · 4 notes',
    soundWindchimeLabel: 'Wind Chime · 4 notes',
    soundMarimbaLabel: 'Sunrise · 4 notes',
    atomicQuoteKicker: 'ATOMIC HABITS · TODAY',
    templateDetailDescLabel: 'Routine Guide',
    templateDetailAddBtn: 'Add to Active Habits',
    templateDetailAlreadyAdded: 'Already in Active Habits',
    // Expanded Maintenance Milestones & Progression Chart
    milestonesRoadmapTitle: 'Habit Maintenance Roadmap',
    milestonesRoadmapSub: 'Day milestones on your journey from 1st rep to automatic habit',
    milestonesNextTarget: (label: string, left: number) =>
      `${left} to reach "${label}"`,
    milestonesFilterAll: 'All',
    milestonesFilterUnlocked: 'Unlocked',
    milestonesFilterLocked: 'Locked',
    milestoneCatResilience: 'Resilience & Recovery',
    milestoneCatMastery: 'Autonomy & Mastery',
    milestoneCatRhythm: 'Daily Rhythm & Volume',
    milestoneUnitTimes: 'TIMES',
    milestoneFullDays15Title: '15 Golden Days',
    milestoneFullDays15Desc: 'Complete 100% of scheduled habits across 15 days.',
    milestoneFullDays30Title: 'Perfect Month',
    milestoneFullDays30Desc: 'Achieve 30 full 100% days on Kora.',
    milestoneStreak66Title: '66-Day Automatic',
    milestoneStreak66Desc: 'Reach the 66-day scientific threshold where habits become automatic.',
    milestoneStreak100Title: '100-Day Legend',
    milestoneStreak100Desc: 'Hold an unbroken 100-day discipline streak.',
    milestoneLite3Title: '2-Min Saver',
    milestoneLite3Desc: 'Keep momentum alive 3 times using the 2-minute light step.',
    milestoneLite10Title: 'Steady Through Fatigue',
    milestoneLite10Desc: 'Complete 10 low-energy 2-minute sessions instead of quitting.',
    milestoneBounceBackTitle: 'Never Miss Twice',
    milestoneBounceBackDesc: 'Return and complete a full day right after missing one day.',
    milestoneShieldUsedTitle: 'Shielded Keeper',
    milestoneShieldUsedDesc: 'Protect a streak successfully using your Streak Shield.',
    milestoneReflect7Title: 'Mindful Mirror',
    milestoneReflect7Desc: 'Log 7 mood reflections after completing habits.',
    milestoneAutonomyStartTitle: 'Solo Challenger',
    milestoneAutonomyStartDesc: 'Silence app reminders to test a 7-day self-driven challenge.',
    milestoneMastered1Title: 'Formed 1 Habit',
    milestoneMastered1Desc: 'Graduate 1 habit into an automatic part of daily life.',
    milestoneMastered3Title: 'Habit Craftsman',
    milestoneMastered3Desc: 'Master and graduate 3 core habits on Kora.',
    milestoneMorning10Title: 'Morning Anchor',
    milestoneMorning10Desc: 'Complete 10 morning-window habit sessions.',
    milestoneEvening10Title: 'Calm Closer',
    milestoneEvening10Desc: 'Complete 10 evening wind-down habit sessions.',
    milestoneWeekend4Title: 'Weekend Steady',
    milestoneWeekend4Desc: 'Show up and complete habits on 4 weekend days (Sat/Sun).',
    milestoneCheckins365Title: '365 Reps Club',
    milestoneCheckins365Desc: 'Log 365 total completed habit reps across Kora.',
    toastLanguageChanged: 'Switched to English',
    languageVi: 'Tiếng Việt',
    languageEn: 'English',
    accountQuietGroupCaption: 'More from Kora',
    coffeeRowTitle: 'Buy me a coffee',
    coffeeRowSub: 'A small cup helps keep Kora calm & ad-free',
    coffeeModalTitle: 'Buy me a coffee',
    coffeeModalBody: (name: string) =>
      name
        ? `Thank you for spending part of your day with Kora, ${name}. Kora is crafted independently with no ads — if it brings a little calm to your routine, a coffee means the world.`
        : 'Thank you for spending part of your day with Kora. Kora is crafted independently with no ads — if it brings a little calm to your routine, a coffee means the world.',
    coffeeTierOne: '1 cup · $2',
    coffeeTierTwo: '2 cups · $4',
    coffeeTierThree: 'Cheer on · $8',
    coffeeOpenLinkBtn: 'Open Buy Me a Coffee',
    coffeeCopyLinkBtn: 'Copy support link',
    coffeeBankLabel: 'Direct transfer',
    coffeeCopyAccountBtn: 'Copy',
    coffeeCopiedToast: 'Copied to clipboard',
    coffeeFootnote: 'Completely optional — Kora stays free either way.',
    reviewRowTitle: 'Send a quick review',
    reviewRowSub: 'Share a short thought to help improve Kora',
    reviewRowRatedSub: (stars: number) => `You rated ${stars}/5 ★ · Tap to edit`,
    reviewModalTitle: 'Share your thoughts',
    reviewModalBody: (name: string) =>
      name
        ? `How has Kora been feeling for you, ${name}? A quick rating helps shape what comes next.`
        : 'How has Kora been feeling for you? A quick rating helps shape what comes next.',
    reviewRating1: 'Needs work',
    reviewRating2: 'Okay so far',
    reviewRating3: 'Pretty good',
    reviewRating4: 'Really like it',
    reviewRating5: 'Love it!',
    reviewQuickTagsLabel: 'What stands out? (optional)',
    reviewTagEasy: 'Easy to use',
    reviewTagCalm: 'Calm design',
    reviewTagStreak: 'Great for streaks',
    reviewTagFeature: 'Feature idea',
    reviewNoteLabel: 'Short note (optional)',
    reviewNotePlaceholder: 'Anything you enjoy or wish Kora did better...',
    reviewSubmitBtn: 'Send review',
    reviewUpdateBtn: 'Update review',
    reviewThankYouToast: (name: string) =>
      name ? `Thank you for your feedback, ${name}!` : 'Thank you for your feedback!',
  },
  vi: {
    tagline: 'Bước nhỏ mỗi ngày, nhịp sống bền lâu',
    greetingWithName: (name: string) => `Chào ${name}`,
    navToday: 'Hôm nay',
    navHabits: 'Thói quen',
    navDiscover: 'Khám phá',
    navInsights: 'Thống kê',
    navAccount: 'Tài khoản',
    navSettings: 'Cài đặt',
    todayBadge: 'Hôm nay',
    historyBadge: 'Lịch sử',
    upcomingBadge: 'Sắp tới',
    jumpToday: 'Về hôm nay',
    allDone: (name = '') =>
      name.trim()
        ? `Tuyệt vời lắm ${name.trim()}! Trọn vẹn hôm nay rồi`
        : 'Quá đỉnh! Trọn vẹn hôm nay rồi',
    readyToStart: (name = '') =>
      name.trim()
        ? `${name.trim()} đã sẵn sàng cho hôm nay chưa?`
        : 'Sẵn sàng bắt đầu',
    completedOf: (c: number, t: number, name = '') => {
      const n = name.trim();
      if (t <= 0) return n ? `${n} đã sẵn sàng bắt đầu chưa?` : 'Sẵn sàng bắt đầu';
      if (c <= 0) return n ? `${n} ơi, mình bắt đầu bước đầu tiên nhé` : 'Bắt đầu bước đầu tiên nào';
      if (c / t < 0.5) return n ? `Đang vào nhịp rồi ${n}, cứ từ từ tiếp tục nhé` : 'Đang vào nhịp rồi, tiếp tục nhé';
      return n ? `Sắp chạm đích rồi ${n} ơi! Cố thêm chút nữa nha` : 'Sắp chạm đích rồi! Cố thêm chút nữa';
    },
    habitsPlanned: (n: number) => `${n} thói quen dự kiến`,
    schedulePreview: 'Chế độ xem trước lịch trình',
    dayStreak: (s: number) => `Chuỗi ${s} ngày`,
    restCount: (r: number) => `${r} nghỉ`,
    dailyTimeline: 'Nhịp sống hôm nay',
    plannedSchedule: 'Lịch trình dự kiến',
    plannedCount: (n: number) => `${n} thói quen`,
    nowLabel: 'Hiện tại',
    addHabitSlot: 'Thêm thói quen vào lịch trình',
    noHabits: 'Chưa có thói quen nào',
    noHabitsSub: 'Nhấn dấu + để tự tạo thói quen đầu tiên hoặc chọn nhanh từ thư viện.',
    noHabitsPastTitle: 'Không có thói quen nào trong ngày này',
    noHabitsPastSub: 'Thói quen chỉ được tính từ ngày tạo trở đi để số liệu thống kê luôn chính xác.',
    browseLibraryCta: 'Mở thư viện mẫu',
    createFirstCta: 'Tạo thói quen đầu tiên',
    Anytime: 'Cả ngày',
    Morning: 'Buổi sáng',
    Afternoon: 'Buổi chiều',
    Evening: 'Buổi tối',
    allPeriods: 'Tất cả',
    restDay: 'Ngày nghỉ',
    undoRest: 'Hủy ngày nghỉ',
    skipRest: 'Nghỉ hôm nay (giữ chuỗi)',
    decrease: 'Giảm số lượng',
    editHabit: 'Chỉnh sửa',
    archiveHabit: 'Tạm dừng thói quen',
    restoreHabit: 'Tiếp tục tập lại',
    deleteHabit: 'Xóa thói quen',
    minUnit: 'phút',
    streakShort: (s: number) => `${s} ngày`,
    detailCurrentStreak: 'Chuỗi hiện tại',
    detailBestStreak: 'Kỷ lục chuỗi',
    detail30DayRate: 'Độ đều đặn',
    detailHistoryTitle: 'Lịch sử 30 ngày',
    detailNote: 'Ghi chú / Động lực',
    detailNoNote: (name = '') =>
      name.trim()
        ? `Ngày mệt ${name.trim()} chỉ cần làm nhẹ đi một chút thôi, miễn là đừng bỏ cuộc nhé.`
        : 'Ngày mệt chỉ cần làm ít đi một chút, miễn là đừng bỏ cuộc nhé.',
    detailMarkDone: 'Đánh dấu hoàn thành',
    detailCompleted: 'Đã hoàn thành hôm nay',
    detailPlusOne: '+1 Tiến độ',
    detailUpcomingLock: 'Chưa đến ngày thực hiện',
    detailPastLock: 'Ngày đã qua — chỉ xem lịch sử',
    historyPreview: 'Lịch sử chỉ xem',
    daysLabel: 'ngày',
    // Habits tab
    habitsTitle: 'Thói quen',
    habitsSub: 'Những việc bạn đang duy trì mỗi ngày',
    habitsCountBadge: (n: number, _isGuest: boolean, limit: number) =>
      `${n}/${limit} đang tập`,
    tabActive: 'Đang tập',
    tabDiscover: 'Khám phá',
    tabArchived: 'Tạm dừng',
    noActiveHabits: 'Chưa có thói quen nào',
    noActiveHabitsSub: 'Bấm + để tự tạo hoặc chọn nhanh mẫu bên dưới nhé.',
    noArchivedHabits: 'Chưa có thói quen tạm dừng',
    noArchivedHabitsSub: 'Khi bận rộn, bạn có thể tạm dừng ở đây để ẩn khỏi Hôm nay mà vẫn giữ trọn lịch sử tập luyện.',
    tabDiscoverBlueprints: 'Blueprints',
    tabDiscoverPods: 'Nhóm tập',
    discoverTitle: 'Khám phá',
    discoverMainSub: 'Công thức cộng đồng & nhóm tập chung 3–5 người',
    discoverPodsSub: 'Nhóm nhỏ 3–5 người cùng giữ nhịp trong im lặng — không chat rác, chỉ cổ vũ 1 chạm.',
    podsGuestTitle: 'Cùng giữ nhịp trong Micro-Pod',
    podsGuestBody: 'Đăng nhập để tạo hoặc tham gia nhóm 3–5 người và thả cổ vũ cho nhau mỗi ngày.',
    podsGuestBtn: 'Đăng nhập để tham gia',
    podsCreateBtn: 'Tạo nhóm',
    podsJoinPlaceholder: 'Nhập mã mời (vd KORA7B)...',
    podsJoinBtn: 'Vào nhóm',
    podsMySection: 'Nhóm bạn đang tham gia',
    podsOpenSection: 'Nhóm đang mở chờ thêm bạn',
    podsEmptyTitle: 'Bạn chưa tham gia Micro-Pod nào',
    podsEmptySub: 'Tạo nhóm từ một thói quen đang tập hoặc nhập mã mời của bạn bè ở trên nhé.',
    podsSelectHabitTitle: 'Chọn thói quen lập nhóm',
    podsSelectHabitSub: 'Tối đa 5 người cùng xem trạng thái check-in hôm nay và cổ vũ nhau nhẹ nhàng.',
    podsNoHabitsHint: 'Hãy tạo ít nhất 1 thói quen trước rồi lập nhóm cho thói quen đó nhé.',
    podsMemberCount: (count: number, max: number) => `${count}/${max} người`,
    podsCodeLabel: 'Mã',
    podsCodeCopied: (code: string) => `Đã chép mã mời ${code}`,
    podsYouBadge: 'Bạn',
    podsStatusDone: 'Đã xong',
    podsStatusRest: 'Nghỉ ngơi',
    podsStatusPending: 'Chờ check-in',
    podsCheerSentToast: (name: string, emoji: string) => `Đã gửi cổ vũ ${emoji} tới ${name}!`,
    podsAlreadyCheered: 'Hôm nay đã cổ vũ rồi',
    podsReceivedCheers: (count: number) => `Hôm nay nhận ${count} lượt cổ vũ`,
    podsJoinBtnAction: 'Tham gia',
    podsLeaveBtn: 'Rời nhóm',
    podsFullError: 'Nhóm này đã đủ tối đa 5 người rồi.',
    podsNotFoundError: 'Không tìm thấy mã mời hoặc nhóm đã đóng.',
    podsCreatedToast: (code: string) => `Đã tạo nhóm tập! Mã mời: ${code}`,
    podsJoinedToast: 'Đã tham gia Micro-Pod!',
    podsLeftToast: 'Đã rời khỏi Micro-Pod',
    podsTodayDoneCount: (done: number, total: number) => `${done}/${total} người đã xong hôm nay`,
    podsTodayShortBadge: (done: number, total: number) => `Nhóm ${done}/${total} xong`,
    podsChallengeDay: (day: number, total: number) =>
      total > 0 ? `Ngày ${day}/${total}` : 'Hằng ngày',
    podsDailyOngoing: 'Duy trì hằng ngày',
    podsChallengeDaysOption: (n: number) => (n === 0 ? 'Hằng ngày' : `${n} ngày`),
    podsOpenLabel: 'Công khai',
    podsPrivateLabel: 'Riêng tư (Mã mời)',
    podsTitleLabel: 'Tên nhóm tập',
    podsTitlePlaceholder: 'Vd: Team dậy sớm 6h30...',
    podsDescLabel: 'Mục tiêu chung (1 câu ngắn)',
    podsDescPlaceholder: 'Lời nhắn hoặc mục tiêu chung của nhóm (tùy chọn)...',
    podsDurationLabel: 'Chu kỳ thử thách',
    podsVisibilityLabel: 'Quyền tham gia',
    podsHabitPickLabel: 'Thói quen tập chung',
    podsCreateSubmitBtn: 'Lập nhóm tập',
    podsStreakMetric: 'Chuỗi nhóm',
    podsChallengeMetric: 'Chặng',
    podsWeeklyMetric: 'Đều đặn 7 ngày',
    podsDetailOverviewTitle: 'Nhịp chung hôm nay',
    podsDetailMembersTitle: 'Thành viên & Nhịp 7 ngày',
    podsDetailActivityTitle: 'Cổ vũ & Nhắc nhẹ hôm nay',
    podsDetailNoActivity: 'Hoàn thành hoặc gửi một cái vỗ tay để thắp lửa cho cả nhóm hôm nay nhé.',
    podsDoneAt: (time: string) => `Đã xong · ${time}`,
    podsNudgeBtn: 'Nhắc nhẹ',
    podsNudgedBtn: 'Đã nhắc',
    podsNudgeSentToast: (name: string) => `Đã gửi lời nhắc nhẹ 👋 tới ${name}`,
    podsCheerNotifTitle: (sender: string, emoji: string, podTitle: string) =>
      emoji === '👋'
        ? `${sender} vừa nhắc nhẹ bạn trong nhóm "${podTitle}"`
        : `${sender} vừa thả ${emoji} cổ vũ bạn trong nhóm "${podTitle}"`,
    podsCheerNotifBody: (emoji: string, userName = '') =>
      emoji === '👋'
        ? userName.trim()
          ? `${userName.trim()} ơi, đồng đội đang chờ bạn giữ trọn nhịp hôm nay đó!`
          : 'Đồng đội đang chờ bạn check-in một bước nhỏ hôm nay đó!'
        : userName.trim()
        ? `Cứ giữ nhịp đều thế nhé ${userName.trim()} — sự kỷ luật của bạn truyền cảm hứng cho cả nhóm!`
        : 'Cứ giữ nhịp đều nhé — đồng đội rất trân trọng sự kỷ luật của bạn!',
    podsViewDetailBtn: 'Chi tiết nhóm',
    podsInviteFriendsBtn: 'Chép mã mời',
    podsHostBadge: 'Trưởng nhóm',
    podsAutoHabitJoinedToast: (habitName: string) =>
      `Đã vào nhóm & thêm "${habitName}" vào lịch Hôm nay!`,
    podsBackToDiscover: 'Khám phá',
    podsTabMembers: 'Thành viên',
    podsTabStats: 'Thống kê',
    podsStatsSectionTitle: 'Thống kê nhóm 7 ngày',
    podsStatsTotalCheckins: 'Lượt tuần này',
    podsStatsPeakDay: 'Ngày cao nhất',
    podsStatsAvgDaily: 'Trung bình/ngày',
    podsStatsInteractions: 'Cổ vũ & Chia sẻ',
    podsStatsTodayBreakdown: 'Phân bổ hôm nay',
    podsStatsMemberCompareTitle: 'So sánh đều đặn 7 ngày',
    podsShareReportBtn: 'Chia sẻ',
    podsDownloadPngBtn: 'Tải ảnh',
    podsDownloadCsvBtn: 'CSV',
    podsDownloadedToast: (filename: string) => `Đã tải xuống ${filename}`,
    podsSharedCopiedToast: 'Đã sao chép tóm tắt thống kê nhóm',
    podsLeaderboardTitle: 'Xếp hạng & Thành viên',
    podsRankBadge: (rank: number) => `#${rank}`,
    podsWeeklyMemberScore: (doneDays: number, pct: number) =>
      `${doneDays}/7 ngày · ${pct}%`,
    podsYourRankBadge: (rank: number) => `Hạng #${rank}`,
    accountPodsTitle: 'Nhóm tập của bạn',
    accountPodsExploreBtn: 'Tìm / Tạo',
    accountPodsEmpty: 'Tham gia hoặc tạo nhóm 3–5 người để cùng giữ kỷ luật mỗi ngày.',
    todayFilterAll: 'Tất cả',
    todayFilterPersonal: 'Cá nhân',
    todayFilterPod: 'Nhóm tập',
    todayTabUpcoming: 'Lịch trình',
    todayTabDone: 'Đã xong',
    todayViewTimeline: 'Lịch',
    todayViewStack: 'Thẻ',
    filterStatusAll: 'Tất cả',
    filterStatusPending: 'Chưa xong',
    filterStatusDone: 'Đã xong',
    stackSwipeDone: 'Xong ✓',
    stackSwipeUndo: 'Chưa xong ↺',
    stackSwipeLater: 'Thẻ sau →',
    stackHint: 'Vuốt phải để hoàn thành · Vuốt trái qua thẻ tiếp theo',
    stackLockedHint: 'Chưa đến giờ ghi nhận · Dùng ← / → hoặc vuốt trái để xem thẻ khác',
    stackSwipeLockMsg: (hhmm: string) => `Mở lúc ${hhmm}`,
    discoverStackHint: 'Vuốt phải để áp dụng · Vuốt trái xem mẫu khác',
    discoverStackApply: 'Áp dụng ✓',
    overviewNextFocusTag: 'VIỆC KẾ TIẾP',
    overviewNextFocusAllDone: 'Hôm nay đã trọn vẹn!',
    overviewNextFocusSub: (done: number, total: number) => `Đã hoàn thành ${done}/${total} thói quen`,
    overviewWeeklyTag: 'PHONG ĐỘ 7 NGÀY',
    overviewWeeklyAvg: (pct: number) => `TB ${pct}%`,
    overviewWeeklyCheckins: (n: number) => `${n} lượt xong`,
    stackCompleteBtn: 'Hoàn thành',
    stackCompletedBtn: 'Đã hoàn thành',
    stackLaterBtn: 'Để sau',
    podsDeleteBtn: 'Xóa nhóm',
    podsDeleteConfirmTitle: (title: string) => `Xóa nhóm "${title}"?`,
    podsDeleteConfirmSub: 'Nhóm này sẽ giải tán và gỡ khỏi danh sách của mọi thành viên. Thói quen cá nhân và lịch sử của từng người vẫn được giữ an toàn.',
    podsConfirmDeleteBtn: 'Xác nhận xóa nhóm',
    podsDeletedToast: 'Đã xóa nhóm tập',
    podsJoinConfirmTitle: 'Xác nhận tham gia nhóm?',
    podsJoinAutoHabitNote: (habitName: string) =>
      `Khi tham gia, thói quen "${habitName}" sẽ tự động được thêm vào lịch Hôm nay để bạn tập cùng nhóm.`,
    podsJoinMatchedHabitNote: (habitName: string) =>
      `Nhóm sẽ liên kết thẳng với thói quen "${habitName}" đang có trên lịch của bạn.`,
    podsJoinConfirmBtn: 'Xác nhận vào nhóm',
    podsJournalTitle: 'Nhật ký chia sẻ trong nhóm',
    podsJournalSub: 'Chia sẻ nhanh cảm nhận, mẹo hay hoặc khoảnh khắc giữ nhịp hôm nay.',
    podsJournalPlaceholder: 'Hôm nay của bạn thế nào? Chia sẻ ngắn với nhóm...',
    podsJournalSendBtn: 'Chia sẻ',
    podsJournalEmpty: 'Chưa có chia sẻ nào — hãy viết dòng cập nhật đầu tiên cho cả nhóm nhé!',
    podsJournalRateLimit: 'Hôm nay bạn đã chia sẻ đủ lượt trong nhóm để giữ không gian gọn nhẹ rồi.',
    podsJournalPostedToast: 'Đã chia sẻ cùng nhóm!',
    accountInsightsTitle: 'Thống kê & Tiến độ',
    accountInsightsSub: 'Chuỗi ngày, độ đều đặn & heatmap hàng tháng',
    discoverAdoptions: (n: number) => `${n} người đang tập`,
    discoverAdoptBtn: 'Áp dụng',
    discoverAdoptedBadge: 'Đã có',
    discoverRefreshBtn: 'Làm mới',
    discoverEmptyTitle: 'Chưa có Blueprint nào trong nhóm này',
    discoverEmptySub: 'Bạn có thể bật "Chia sẻ cộng đồng" trong form tạo/sửa thói quen để chia sẻ công thức đầu tiên nhé.',
    discoverAuthorPrefix: 'Từ',
    discoverCloneHint: 'Bạn có thể chỉnh lại khung giờ & tần suất cho hợp lịch trước khi lưu',
    templateLibrary: 'Gợi ý nhanh',
    templateLibrarySub: 'Chạm để thêm vào lịch của bạn',
    addTemplate: 'Thêm',
    addedTemplate: 'Đã thêm',
    // Insights
    insightsTitle: 'Thống kê',
    insightsSub: 'Nhìn lại chặng đường bạn đã đi qua',
    insightsEmpty: 'Check-in một thói quen hôm nay để bắt đầu xem biểu đồ nhé.',
    currentStreak: 'Chuỗi hiện tại',
    completionRate: 'Tỷ lệ hoàn thành',
    totalCheckins: 'Tổng lượt check-in',
    bestHabit: 'Thói quen tốt nhất',
    consistencyPct: (p: number) => `Đều đặn ${p}%`,
    monthlyHeatmap: 'Biểu đồ đều đặn tháng',
    tapSquare: 'Chạm vào ô để xem chi tiết ngày',
    less: 'Ít',
    more: 'Nhiều',
    habitBreakdown: 'Mức độ duy trì từng thói quen',
    dayCompleted: 'Hoàn thành',
    dayDoneShort: 'Hoàn thành',
    dayMissed: 'Chưa làm',
    openInToday: 'Mở ngày này trong Hôm nay',
    // Notifications
    notifTitle: 'Thông báo',
    notifSub: 'Nhắc giờ & cột mốc của bạn',
    notifMarkAll: 'Đọc hết',
    notifClear: 'Xóa hết',
    notifEmpty: 'Chưa có thông báo mới',
    notifEmptySub: 'Khi tới giờ nhắc hoặc giữ chuỗi dài, tin mới sẽ hiện ở đây.',
    notifWelcomeTitle: (name: string) =>
      name ? `Chào ${name}!` : 'Chào mừng đến Kora!',
    notifWelcomeBody: (count: number) =>
      count > 0
        ? `Bạn đã chọn ${count} thói quen. Thử check-in ngay hôm nay để mở khóa ngày đầu tiên nhé!`
        : 'Tạo thói quen đầu tiên bất cứ lúc nào — chỉ cần bắt đầu nhỏ thôi.',
    notifReminderSetTitle: 'Đã bật nhắc hằng ngày',
    notifReminderSetBody: (time: string) =>
      `Mình sẽ nhắc bạn vào lúc ${time} mỗi ngày nhé.`,
    notifFullDayTitle: (name = '') =>
      name.trim() ? `${name.trim()} thắng bản thân 100% hôm nay!` : 'Thắng bản thân 100% hôm nay!',
    notifFullDayBody: (s: number, name = '') =>
      name.trim()
        ? `Hôm nay ${name.trim()} đã giữ trọn lời hứa với chính mình. Chuỗi kỷ luật ${s} ngày — nhớ nghỉ ngơi sớm mai giữ tiếp nhé!`
        : `Hôm nay bạn đã không chiều theo sự trì hoãn. Chuỗi kỷ luật: ${s} ngày — mai giữ tiếp nhé!`,
    notifStreakTitle: (s: number, name = '') =>
      name.trim() ? `${name.trim()} giữ vững ${s} ngày liên tiếp!` : `Giữ vững ${s} ngày liên tiếp!`,
    notifStreakBody: (habitName: string, userName = '') =>
      userName.trim()
        ? `Rất đáng khen ${userName.trim()} ơi — bạn vừa hoàn thành "${habitName}" hôm nay. Chính sự đều đặn này đang thay đổi bạn mỗi ngày!`
        : `Bạn đã vượt qua "${habitName}" hôm nay. Chính sự đều đặn này sẽ thay đổi bạn!`,
    // Onboarding Stepper
    stepOf: (cur: number, total: number) => `Bước ${cur} / ${total}`,
    onbSkip: 'Bỏ qua',
    onbBack: 'Quay lại',
    onbNext: 'Tiếp tục',
    onbFinish: 'Bắt đầu ngay',
    onbStep1Title: 'Chào bạn đến với Kora',
    onbStep1Sub: '1% tốt hơn mỗi ngày — bắt đầu đủ nhỏ để chắc chắn làm được.',
    onbNameLabel: 'Mình gọi bạn là gì cho thân quen?',
    onbNamePlaceholder: 'Tên của bạn (VD: Minh, Linh...)',
    onbGoalLabel: 'Lúc này bạn muốn tập trung vào điều gì?',
    goalHealth: 'Sức khỏe & Năng lượng',
    goalHealthSub: 'Uống nước, vận động, ngủ đủ',
    goalFocus: 'Tập trung & Công việc',
    goalFocusSub: 'Deep work, kế hoạch đầu ngày',
    goalMindfulness: 'Tâm trí & Thư giãn',
    goalMindfulnessSub: 'Thiền, đọc sách, biết ơn',
    goalBalance: 'Cân bằng toàn diện',
    goalBalanceSub: 'Nhịp sống đều đặn cả ngày',
    onbStep2Title: 'Chọn giờ nhắc mỗi ngày',
    onbStep2Sub: 'Khung giờ nào tiện nhất để nhắc bạn check-in?',
    onbMorningSlot: 'Dậy sớm',
    onbStandardSlot: 'Đầu buổi sáng',
    onbMiddaySlot: 'Giữa ngày',
    onbEveningSlot: 'Tổng kết tối',
    onbCustomTime: 'Hoặc tự nhập giờ bạn muốn (HH:MM)',
    onbStep3Title: 'Chọn 1–3 thói quen cốt lõi',
    onbStep3Sub: 'Khởi đầu tối đa 3 việc để dễ thắng đều đặn. Khi thành thói quen tự nhiên, bạn sẽ mở thêm slot mới.',
    onbSelectedCount: (n: number) => `${n}/3 đã chọn`,
    onbStep4Title: 'Sẵn sàng rồi!',
    onbStep4Sub: 'Mọi thứ được lưu gọn ngay trên máy của bạn.',
    onbSummaryProfile: 'Hồ sơ',
    onbSummaryGoal: 'Trọng tâm',
    onbSummaryReminder: 'Giờ nhắc nhở',
    onbSummaryHabits: 'Thói quen khởi đầu',
    onbBlankStart: 'Bắt đầu trống (tự thêm sau)',
    // Account & Settings
    accountTitle: 'Tài khoản',
    accountSub: 'Hồ sơ cá nhân & nhịp sống của bạn',
    accountStatsHabits: 'Đang tập',
    accountStatsStreak: 'Chuỗi ngày',
    accountStatsRate: 'Đều đặn',
    accountRhythmLabel: 'nhịp',
    accountGuestLabel: 'Chế độ Khách',
    accountSettingsBtn: 'Cài đặt ứng dụng',
    accountSettingsSub: 'Giao diện, nhắc nhở, ngôn ngữ & dữ liệu',
    editProfileBtn: 'Chỉnh sửa',
    editProfileTitle: 'Chỉnh sửa hồ sơ',
    profileAvatarLabel: 'Ảnh đại diện',
    avatarUploadBtn: 'Tải ảnh từ máy',
    avatarUseGoogleBtn: 'Dùng ảnh Google',
    avatarPresetsLabel: 'Ảnh đại diện mẫu',
    profileBioLabel: 'Giới thiệu ngắn',
    profileBioPlaceholder: 'Vài dòng nhắn nhủ cho mục tiêu của bạn...',
    profileDefaultBio: 'Rèn thói quen nhẹ nhàng, giữ kỷ luật từng ngày.',
    settingsGroupGeneral: 'Chung & Giao diện',
    settingsGroupReminders: 'Nhắc nhở & Lịch',
    settingsGroupData: 'Dữ liệu & Hệ thống',
    authVisualBadge: 'Bước nhỏ mỗi ngày',
    authVisualTitle: 'Bắt đầu nhịp sống bền lâu',
    authVisualSub: 'Theo dõi thói quen tinh gọn, giữ động lực tự nhiên không áp lực.',
    authVisualStep1: 'Đăng ký hoặc đăng nhập Kora',
    authVisualStep2: 'Mang theo mọi thói quen & lịch sử',
    authVisualStep3: 'Nhắc đúng giờ & giữ chuỗi kỷ luật',
    backToAccount: 'Tài khoản',
    settingsTitle: 'Cài đặt',
    settingsSub: 'Tùy chỉnh giao diện, nhắc nhở & dữ liệu',
    profileHeader: 'Hồ sơ cá nhân',
    profileName: 'Tên hiển thị',
    profileNamePlaceholder: 'Nhập tên của bạn...',
    profileGoal: 'Trọng tâm hiện tại',
    saveProfile: 'Lưu',
    language: 'Ngôn ngữ',
    languageSub: 'Chọn ngôn ngữ hiển thị',
    themeLabel: 'Giao diện',
    themeSub: 'Theo thiết bị hoặc tự chọn Sáng / Tối',
    themeSystem: 'Hệ thống',
    themeLight: 'Sáng',
    themeDark: 'Tối',
    colorThemeLabel: 'Màu chủ đạo',
    colorThemeSub: 'Chọn bảng màu giao diện yêu thích',
    colorThemeApricot: 'San hô',
    colorThemeEmerald: 'Ngọc lục',
    colorThemeLavender: 'Oải hương',
    darkMode: 'Chế độ tối',
    darkModeSub: 'Dịu mắt hơn vào buổi tối',
    liquidGlass: 'Liquid Glass',
    liquidGlassSub: 'Hiệu ứng kính mờ nhẹ nhàng',
    haptics: 'Rung phản hồi',
    hapticsSub: 'Rung nhẹ mỗi lần tick hoàn thành',
    reminder: 'Giờ nhắc chính',
    reminderSub: 'Nhắc check-in nhịp sống trong ngày',
    dataHeader: 'Dữ liệu của bạn',
    exportBackup: 'Sao lưu JSON',
    exportBackupSub: 'Tải về file chứa thói quen & lịch sử',
    importBackup: 'Khôi phục JSON',
    importBackupSub: 'Nạp lại từ file đã sao lưu',
    replayOnboarding: 'Xem lại hướng dẫn đầu',
    replayOnboardingSub: 'Mở lại 4 bước thiết lập ban đầu',
    clearAllData: 'Xóa toàn bộ dữ liệu',
    clearAllDataSub: 'Xóa sạch thói quen & hồ sơ trên máy này',
    exportBtn: 'Xuất',
    importBtn: 'Nhập',
    openBtn: 'Mở',
    clearBtn: 'Xóa',
    backupModalTitle: 'Sao lưu & Khôi phục JSON',
    backupExportTab: 'Xuất sao lưu',
    backupImportTab: 'Khôi phục',
    backupCopyHint: 'Sao chép chuỗi JSON bên dưới hoặc tải file về máy để lưu trữ an toàn.',
    backupDownloadBtn: 'Tải file .json',
    backupCopyBtn: 'Sao chép JSON',
    backupImportHint: 'Dán nội dung bản sao lưu Kora JSON vào bên dưới để khôi phục.',
    backupImportPlaceholder: '{ "app": "kora", ... }',
    backupImportAction: 'Khôi phục dữ liệu',
    clearConfirmTitle: 'Xóa toàn bộ dữ liệu Kora?',
    clearConfirmSub: 'Tất cả thói quen, lịch sử check-in và thông báo trên thiết bị này sẽ bị xóa vĩnh viễn.',
    pwaInstallTitle: 'Cài đặt ứng dụng Kora',
    pwaInstallSub: 'Thêm Kora ra màn hình chính để check-in nhanh như app riêng',
    pwaInstallIosSub: 'Trên Safari, chạm Chia sẻ -> "Thêm vào MH chính"',
    pwaInstallInstalledSub: 'Đang chạy ở chế độ ứng dụng độc lập',
    pwaInstallBtn: 'Cài đặt',
    pwaInstalledBadge: 'Đã cài',
    pwaIosHintToast: 'Trên Safari, bấm biểu tượng Chia sẻ -> Thêm vào MH chính',
    pwaBrowserMenuHintToast: 'Mở menu trình duyệt (⋮) -> chọn "Cài đặt ứng dụng"',
    cancelBtn: 'Hủy',
    confirmClearBtn: 'Xác nhận xóa',
    // Editor
    newHabit: 'Thói quen mới',
    habitNamePlaceholder: 'Tên thói quen...',
    pickerTitle: 'Màu sắc & Biểu tượng',
    pickerTabIcons: 'Biểu tượng',
    pickerTabEmoji: 'Emoji',
    pickerCustomColor: 'Tự chọn',
    pickerEmojiLabel: 'Chọn hoặc nhập emoji từ trình duyệt',
    pickerEmojiPlaceholder: 'Nhập / dán emoji (Win + .)',
    pickerEmojiHint: 'Mẹo: Nhấn Win + . (Windows) hoặc ⌃⌘Space (Mac) để mở bảng emoji trình duyệt.',
    pickerDoneBtn: 'Lưu & Đóng',
    pickerCloseBtn: 'Đóng',
    lblGoalType: 'Hình thức theo dõi',
    simpleCheckin: 'Đánh dấu',
    counterTarget: 'Đếm số lượng',
    lblTarget: 'Mục tiêu / ngày',
    lblUnit: 'Đơn vị',
    lblTime: 'Giờ (HH:MM)',
    suggestedHabitTimes: 'Giờ gợi ý',
    invalidTimeFormat: 'Nhập đúng định dạng HH:MM (vd 14:30)',
    timeOutOfPeriod: (period: string, start: string, end: string) =>
      `${period} chỉ nhận khung giờ từ ${start} đến ${end}`,
    lblDuration: 'Thời lượng (phút)',
    lblTimeOfDay: 'Buổi trong ngày',
    lblDistributeEvenly: 'Chia đều trong ngày',
    lblDistributeSub: 'Chia nhỏ thói quen cả ngày thành các mốc giờ cụ thể',
    lblWindowStart: 'Từ giờ (HH:MM)',
    lblWindowEnd: 'Đến giờ (HH:MM)',
    lblSlotCount: 'Số mốc giờ',
    lblPreviewSlots: 'Các mốc dự kiến trong ngày',
    dailySlotProgress: (value: number, target: number, unit?: string) =>
      `${value}/${target} ${unit ?? 'mốc'} trong ngày`,
    recordSlotsOnTimeline: 'Ghi nhận từng lượt trên dòng thời gian.',
    unassignedSlotProgress: (value: number) => `Tiến độ đã ghi chưa gán giờ: ${value}`,
    lblHabitReminder: 'Nhắc nhở đúng giờ',
    lblHabitReminderSub: 'Thông báo khi tới khung giờ thực hiện',
    notificationsLabel: 'Nhắc theo khung giờ',
    notificationsSub: 'Nhắc khi đến đúng giờ của từng thói quen',
    nextReminderPrefix: 'Sắp tới',
    noUpcomingReminder: 'Hôm nay hết mốc nhắc rồi',
    testReminderBtn: 'Thử nhắc',
    notifDueTitle: (name: string, userName = '') =>
      userName.trim() ? `${userName.trim()} ơi, tới giờ "${name}" rồi nè` : `Nhắc nhẹ: đến giờ "${name}" rồi`,
    notifDueBody: (slot: string, detail: string, userName = '') =>
      userName.trim()
        ? `Mốc ${slot}${detail ? ` · ${detail}` : ''} đã tới. ${userName.trim()} dành vài phút chăm chút cho bản thân nhé — Kora luôn cổ vũ bạn!`
        : `Mốc ${slot}${detail ? ` · ${detail}` : ''} đã tới. Dành vài phút cho bản thân nhé — Kora luôn tin bạn làm được!`,
    notifMissedTitle: (name: string, userName = '') =>
      userName.trim() ? `${userName.trim()} ơi, vẫn còn kịp "${name}" hôm nay` : `Nhắc dịu: vẫn còn kịp "${name}"`,
    notifMissedBody: (slot: string, detail: string, userName = '') =>
      userName.trim()
        ? `Đã qua mốc ${slot}${detail ? ` · ${detail}` : ''} một chút rồi, không sao hết ${userName.trim()} nhé — hôm nay làm nhẹ một chút thôi cũng rất đáng quý!`
        : `Đã qua mốc ${slot}${detail ? ` · ${detail}` : ''} một chút, nhưng hôm nay vẫn còn kịp — làm một bước nhỏ thôi cũng rất đáng quý nhé!`,
    notifTestTitle: (habitName: string, userName = '') =>
      userName.trim()
        ? `${userName.trim()} ơi, nhớ "${habitName}" nhé`
        : `Nhắc nhẹ: đừng quên "${habitName}" nhé`,
    notifTestBody: (slot: string, detail: string, userName = '') =>
      userName.trim()
        ? `Đây là lời nhắc thử cho mốc ${slot}${detail ? ` (${detail})` : ''}. Dù ngày hôm nay có bận rộn thế nào, ${userName.trim()} nhớ dành chút thời gian thương lấy bản thân nhé!`
        : `Đây là lời nhắc thử cho mốc ${slot}${detail ? ` (${detail})` : ''}. Tới giờ Kora sẽ ghé nhắc bạn thật nhẹ nhàng để giữ trọn nhịp sống mỗi ngày nhé!`,
    notifTestEmptyTitle: (userName = '') =>
      userName.trim() ? `Kora luôn ở đây nhắc ${userName.trim()} đúng giờ` : 'Kora luôn ở đây nhắc bạn đúng giờ',
    notifTestEmptyBody: (time: string, userName = '') =>
      userName.trim()
        ? `Mỗi ngày lúc ${time}, mình sẽ nhẹ nhàng ghé nhắc ${userName.trim()} giữ nhịp nhé. Khi nào sẵn sàng cứ thêm một thói quen nhỏ nha!`
        : `Mỗi ngày lúc ${time}, mình sẽ nhẹ nhàng ghé nhắc bạn giữ nhịp sống. Khi nào sẵn sàng cứ thêm thói quen đầu tiên nhé!`,
    toastDueReminder: (name: string, slot: string, userName = '') =>
      userName.trim()
        ? `${userName.trim()} ơi (${slot}): dành chút thời gian cho "${name}" nhé!`
        : `Đến giờ (${slot}): dành chút thời gian cho "${name}" nhé!`,
    toastTestReminder: (habitName = '', userName = '') =>
      habitName
        ? userName.trim()
          ? `${userName.trim()} ơi, Kora vừa gửi lời nhắc thử cho "${habitName}" ở chuông thông báo nhé!`
          : `Kora vừa gửi lời nhắc thử cho "${habitName}" — xem ở chuông thông báo nhé!`
        : userName.trim()
        ? `${userName.trim()} ơi, Kora vừa gửi lời nhắc thử vào chuông thông báo rồi đó!`
        : 'Kora vừa gửi lời nhắc thử vào chuông thông báo rồi đó!',
    toastMissedReminders: (count: number, firstName: string, firstSlot: string) =>
      count === 1
        ? `Nhắc bù (${firstSlot}): ${firstName}`
        : `Có ${count} việc đã qua giờ nhắc hôm nay — vẫn kịp làm nhé!`,
    exportCalendarBtn: 'Xuất Lịch (.ics)',
    exportCalendarSub: 'Đưa sang Google / Apple Calendar để báo chuông kể cả khi đóng web',
    toastCalendarExported: (count: number) =>
      `Đã tải ${count} lịch nhắc vào file kora-reminders.ics`,
    toastCalendarEmpty: 'Chưa có thói quen nào đang bật nhắc nhở để xuất lịch',
    toastNotifOn: 'Đã bật nhắc nhở theo khung giờ',
    toastNotifOff: 'Đã tạm tắt nhắc nhở',
    lblFrequency: 'Tần suất lặp lại',
    everyDay: 'Mỗi ngày',
    daysPerWk: (n: number) => `${n} ngày/tuần`,
    lblNote: 'Ghi chú / Lý do',
    notePlaceholder: 'Ghi chú động lực (tùy chọn)...',
    lblNoteCommunity: 'Mẹo hoặc lý do hiệu quả',
    noteCommunityPlaceholder: 'Mẹo hoặc lý do thói quen này hiệu quả với bạn...',
    lblVisibility: 'Chế độ hiển thị',
    visibilityPrivate: 'Riêng tư',
    visibilityCommunity: 'Chia sẻ cộng đồng',
    visibilityPrivateSub: 'Chỉ hiển thị riêng cho bạn trên thiết bị này.',
    visibilityCommunitySub: 'Sẵn sàng đăng thành Blueprint & lập Micro-Pod khi đồng bộ Cloud.',
    guestBadge: (count: number, limit: number) => `Chế độ Khách · ${count}/${limit} thói quen`,
    guestSyncCta: 'Đăng nhập / Đăng ký',
    guestAccountPromptBody: 'Đăng nhập hoặc tạo tài khoản Kora để dùng xuyên suốt nhiều thiết bị và mở khóa không giới hạn thói quen.',
    promptMilestoneHabitsTitle: 'Khởi đầu tuyệt vời với 3 thói quen!',
    promptMilestoneHabitsBody: 'Đăng ký hoặc đăng nhập tài khoản Kora để giữ trọn hành trình tập luyện qua mọi thiết bị nhé.',
    promptMilestoneDaysTitle: 'Chúc mừng chuỗi 3 ngày liên tiếp!',
    promptMilestoneDaysBody: 'Đăng nhập tài khoản để bảo toàn chuỗi ngày dù bạn đổi máy hoặc đăng nhập trên điện thoại.',
    promptLimitTitle: 'Đã đạt giới hạn 5 thói quen (Khách)',
    promptLimitBody: 'Chế độ Khách hỗ trợ tối đa 5 thói quen đang hoạt động. Đăng nhập miễn phí để tạo không giới hạn thói quen nhé.',
    promptLimitTip: 'Bạn cũng có thể bấm "Để sau" và tạm dừng bớt thói quen cũ ở tab Thói quen.',
    promptCommunityTitle: 'Sẵn sàng chia sẻ lên cộng đồng',
    promptCommunityBody: 'Đăng nhập để xuất bản thói quen này thành Blueprint và tham gia nhóm Micro-Pod 3–5 người.',
    promptLocalStats: (habits: number, streak: number) =>
      `Đang có trên máy: ${habits} thói quen · Chuỗi ${streak} ngày`,
    promptPrimaryCta: 'Tiếp tục với Google',
    promptNotNow: 'Để sau',
    authScreenTitleSignIn: 'Đăng nhập Kora',
    authScreenTitleSignUp: 'Tạo tài khoản Kora',
    authScreenSubSignIn: 'Tiếp tục giữ nhịp thói quen của bạn trên mọi thiết bị.',
    authScreenSubSignUp: 'Tạo tài khoản mới — toàn bộ thói quen đang tập trên máy sẽ được giữ nguyên vẹn.',
    authNamePlaceholder: 'Tên hiển thị của bạn (tùy chọn)...',
    authOrDivider: 'hoặc',
    authLocalKeepNote: 'Tài khoản mới sẽ giữ thói quen Khách hiện có. Tài khoản đã tồn tại cho phép tải sạch dữ liệu Cloud hoặc gộp thêm không trùng lặp.',
    authOrEmailToggle: 'Hoặc dùng Email & mật khẩu',
    authSignInTab: 'Đăng nhập',
    authSignUpTab: 'Đăng ký',
    authEmailPlaceholder: 'Địa chỉ email...',
    authPasswordPlaceholder: 'Mật khẩu (tối thiểu 6 ký tự)...',
    authSubmitSignIn: 'Đăng nhập',
    authSubmitSignUp: 'Đăng ký tài khoản',
    authCheckEmailNotice: (email: string) =>
      `Mình vừa gửi link xác nhận tới ${email}. Bạn xác nhận xong là đồng bộ Cloud được ngay nhé!`,
    cloudSyncedBadge: (email: string) => `Đã đồng bộ Cloud · ${email}`,
    cloudSyncNowBtn: 'Đồng bộ ngay',
    cloudSyncingBtn: 'Đang đồng bộ...',
    cloudSignOutBtn: 'Đăng xuất',
    toastCloudSynced: (count: number, userName = '') =>
      userName.trim()
        ? `${userName.trim()} ơi, đã sao lưu ${count} thói quen & toàn bộ tiến độ lên Cloud an toàn rồi!`
        : `Đã đồng bộ thành công ${count} thói quen và lịch sử lên Cloud!`,
    toastCloudSignedOut: 'Đã đăng xuất — đã chuyển về chế độ Khách trống trên thiết bị này',
    syncChoiceTitle: 'Tài khoản này đã có dữ liệu trên Cloud',
    syncChoiceBody: (remoteName: string, remoteCount: number, guestCount: number) =>
      `${remoteName ? `Tài khoản "${remoteName}"` : 'Tài khoản này'} hiện đang có ${remoteCount} thói quen trên Cloud, trong khi trên máy cũng có ${guestCount} thói quen ở chế độ Khách.`,
    syncChoiceUseCloudBtn: (remoteCount: number) =>
      `Chỉ tải dữ liệu Cloud (${remoteCount} thói quen)`,
    syncChoiceUseCloudSub: 'Khuyên dùng — giữ tài khoản sạch, không bị lặp hay lẫn thói quen nháp',
    syncChoiceMergeBtn: (guestCount: number) =>
      `Gộp thêm ${guestCount} thói quen Khách vào`,
    syncChoiceMergeSub: 'Tự động bỏ qua các thói quen bị trùng tên hoặc trùng mẫu',
    webPushTitle: 'Thông báo nền khi đóng web',
    webPushSubActive: 'Đang bật — vẫn nhắc bạn đúng giờ kể cả khi đóng trình duyệt',
    webPushSubReady: 'Bật để Kora nhắc đúng giờ kể cả khi bạn đã tắt tab web',
    webPushSubDenied: 'Trình duyệt đang chặn — hãy mở quyền Thông báo ở thanh địa chỉ',
    webPushEnableBtn: 'Bật nhắc nền',
    webPushDisableBtn: 'Tắt',
    webPushTestBtn: 'Thử đẩy nền',
    toastWebPushOn: (userName = '') =>
      userName.trim()
        ? `Đã bật thông báo nền cho ${userName.trim()} — đóng web vẫn nhắc đúng giờ nha!`
        : 'Đã bật thông báo nền — đóng web vẫn nhắc đúng giờ!',
    toastWebPushOff: 'Đã tắt thông báo nền trên trình duyệt này',
    toastWebPushSent: 'Đã gửi Web Push nền — kiểm tra thông báo trên máy bạn nhé!',
    toastWebPushDenied: 'Bạn hãy cấp quyền Thông báo cho trang web trên trình duyệt nhé',
    toastSyncPhase2: 'Đang kết nối Supabase...',
    saveHabit: 'Lưu thói quen',
    // Celebrations, Caring Prompts & Toasts
    cheers: (name = '') => {
      const n = name.trim();
      return n
        ? [
            `Tuyệt vời, ${n}!`,
            `Giữ nhịp tốt lắm, ${n}!`,
            `Xong rồi, ${n} ơi!`,
            `Bước tiến vững lắm, ${n}!`,
          ]
        : [
            'Tuyệt vời lắm!',
            'Giữ nhịp quá đỉnh!',
            'Hoàn thành gọn gàng!',
            'Thêm một bước vững!',
          ];
    },
    habitDoneLine: (habitName: string) => `Đã xong ${habitName}`,
    habitPlusOneBadge: (streak: number) =>
      streak > 0 ? `+1 lượt · Chuỗi ${streak} ngày` : '+1 lượt hoàn thành',
    habitContinueBtn: 'Tiếp tục',
    streakBadgeFull: 'TRỌN VẸN HÔM NAY',
    streakBadgeExt: 'GIỮ VỮNG CHUỖI NGÀY',
    fullDayHeadline: (name = '') =>
      name.trim() ? `100% rồi, ${name.trim()} ơi!` : '100% hôm nay rồi!',
    streakHeadline: (s: number, name = '') =>
      name.trim() ? `${name.trim()}, ${s} ngày liên tiếp!` : `${s} ngày liên tiếp!`,
    streakSubFull: (_name = '') => 'Mọi thói quen hôm nay đều trọn vẹn.',
    streakSubExt: (habitName: string, _userName = '') =>
      `Đã giữ vững "${habitName}".`,
    streakCta: 'Giữ nhịp tuyệt đẹp!',
    deleteConfirmTitle: (habitName: string, userName = '') =>
      userName.trim()
        ? `${userName.trim()} ơi, bạn nỡ bỏ "${habitName}" thật sao?`
        : `Bạn thật sự muốn xóa "${habitName}" sao?`,
    deleteConfirmWithStreak: (streak: number, userName = '') =>
      userName.trim()
        ? `${userName.trim()} đã kiên trì giữ được chuỗi ${streak} ngày với thói quen này rồi đó — công sức mỗi ngày đều rất đáng quý. Nếu xóa hẳn, mọi dấu ấn sẽ biến mất hoàn toàn. Hay là mình tạm dừng một thời gian thôi chứ đừng xóa nhé?`
        : `Bạn đã kiên trì giữ chuỗi ${streak} ngày với thói quen này rồi. Nếu xóa hẳn, toàn bộ lịch sử cố gắng sẽ mất sạch. Hay mình tạm dừng một thời gian thôi nhé?`,
    deleteConfirmNoStreak: (userName = '') =>
      userName.trim()
        ? `Mỗi thói quen bạn tạo ra đều là một mong muốn tốt đẹp cho bản thân, ${userName.trim()} ạ. Nếu dạo này hơi bận hoặc quá tải, bạn cứ tạm dừng hoặc giảm mục tiêu nhẹ lại thôi, đừng bỏ hẳn nhé!`
        : 'Mỗi thói quen bạn chọn đều là một lời hứa nhỏ cho bản thân. Nếu dạo này hơi bận, mình chỉ cần tạm dừng lại thôi chứ đừng xóa hẳn nhé!',
    deleteKeepBtn: 'Giữ lại, mình tập tiếp',
    deletePauseInsteadBtn: 'Chỉ tạm dừng thôi',
    deleteConfirmFinalBtn: 'Vẫn muốn xóa hẳn',
    restCheckinTitle: (userName = '') =>
      userName.trim()
        ? `${userName.trim()} ơi, hôm nay mình nghỉ một nhịp nha?`
        : 'Hôm nay bạn muốn nghỉ một nhịp nha?',
    restCheckinSub: 'Nghỉ ngơi đúng lúc cũng là cách để đi đường dài bền bỉ hơn. Hôm nay bạn thế nào rồi?',
    restReasons: [
      {
        id: 'tired',
        label: 'Hơi mệt / Cần hồi sức',
        reply: (habitName: string, userName = '') =>
          userName.trim()
            ? `Cơ thể đang cần được vỗ về đấy ${userName.trim()} ạ. Cứ yên tâm nghỉ ngơi nhé — chuỗi của "${habitName}" vẫn được giữ nguyên vẹn chờ bạn mai khỏe lại.`
            : `Cứ lắng nghe cơ thể và nghỉ ngơi cho lại sức nhé. Chuỗi của "${habitName}" vẫn được bảo toàn nguyên vẹn đến ngày mai.`,
      },
      {
        id: 'busy',
        label: 'Hôm nay lịch khá bận',
        reply: (habitName: string, userName = '') =>
          userName.trim()
            ? `Có những ngày công việc cuốn đi thật nhanh, đừng tự trách mình nhé ${userName.trim()}. Kora giữ trọn chuỗi "${habitName}" hôm nay để mai bạn tiếp tục nhẹ nhàng.`
            : `Ngày bận rộn ai cũng có lúc gặp phải. Kora giữ trọn chuỗi "${habitName}" hôm nay để mai bạn quay lại nhẹ nhàng hơn.`,
      },
      {
        id: 'recharge',
        label: 'Nghỉ chủ động nạp pin',
        reply: (habitName: string, userName = '') =>
          userName.trim()
            ? `Biết dừng đúng lúc mới đi đường dài được đó ${userName.trim()}! Hôm nay cứ nạp lại năng lượng, mai gặp lại cùng "${habitName}" nhé.`
            : `Biết nghỉ chủ động là rất thông minh! Hôm nay cứ nạp pin thoải mái cho "${habitName}" nhé.`,
      },
      {
        id: 'mood',
        label: 'Tâm trạng chưa ổn lắm',
        reply: (habitName: string, userName = '') =>
          userName.trim()
            ? `Thương bạn một cái nhé ${userName.trim()}. Ngày hơi chùng xuống chỉ cần dịu dàng với chính mình thôi — "${habitName}" vẫn ở đây chờ bạn mai tươi tắn hơn.`
            : `Những ngày tâm trạng chùng xuống hãy thật dịu dàng với bản thân. "${habitName}" vẫn ở đây chờ bạn ngày mai.`,
      },
    ],
    restConfirmBtn: 'Nghỉ hôm nay (giữ chuỗi)',
    restPushThroughBtn: 'Thôi, mình ráng làm chút',
    quickCompletion: (name: string) => `Đã hoàn thành: ${name}`,
    undoCompletion: 'Hoàn tác',
    completeHabitLabel: (name: string) => `Hoàn thành ${name}`,
    uncheckHabitLabel: (name: string) => `Bỏ đánh dấu hoàn thành ${name}`,
    incrementHabitLabel: (name: string) => `Ghi thêm một bước cho ${name}`,
    resumeHabitLabel: (name: string) => `Hủy ngày nghỉ cho ${name}`,
    habitOptionsLabel: (name: string) => `Tùy chọn cho ${name}`,
    habitNotDue: 'Chưa đến giờ',
    habitOpensAt: (time: string) => `Có thể ghi nhận từ ${time}`,
    toastRest: (habitName = '', userName = '') =>
      userName.trim()
        ? `${userName.trim()} nghỉ ngơi nhé — chuỗi "${habitName}" vẫn được bảo toàn`
        : 'Đã đặt Ngày nghỉ — chuỗi vẫn được bảo toàn',
    toastRestOff: (habitName = '', userName = '') =>
      userName.trim()
        ? `Tuyệt vời ${userName.trim()}, mình tiếp tục "${habitName}" hôm nay nhé!`
        : 'Đã hủy Ngày nghỉ',
    toastDeleted: (habitName = '', userName = '') =>
      userName.trim()
        ? `Đã xóa "${habitName}". Khi nào sẵn sàng ${userName.trim()} cứ tạo lại nhé!`
        : 'Đã xóa thói quen',
    toastArchived: (habitName = '', userName = '') =>
      userName.trim()
        ? `${userName.trim()} ơi, "${habitName}" đã chuyển sang Tạm dừng — lịch sử vẫn nguyên vẹn`
        : 'Đã tạm dừng thói quen — lịch sử vẫn nguyên vẹn',
    toastRestored: (habitName = '', userName = '') =>
      userName.trim()
        ? `Chào mừng ${userName.trim()} quay lại tập "${habitName}"!`
        : 'Đã đưa thói quen trở lại Đang tập',
    toastUpdated: 'Đã cập nhật thói quen',
    toastCreated: (habitName = '', userName = '') =>
      userName.trim()
        ? `Đã thêm "${habitName}" — cùng ${userName.trim()} giữ nhịp mới nhé!`
        : 'Đã tạo thói quen mới',
    toastProfileSaved: 'Đã cập nhật hồ sơ',
    toastBackupExported: 'Đã tải bản sao lưu JSON',
    toastBackupCopied: 'Đã sao chép JSON sao lưu',
    toastBackupImported: 'Khôi phục dữ liệu thành công',
    toastBackupInvalid: 'Định dạng JSON sao lưu không hợp lệ',
    toastCleared: 'Đã xóa sạch dữ liệu',
    toastFuture: 'Chưa đến ngày này — chỉ xem trước',
    toastPast: 'Ngày đã qua — chỉ xem lịch sử',
    toastSessionExpired: 'Phiên đăng nhập đã hết hạn — vui lòng đăng nhập lại',
    // Focus Timer & Milestones
    focusTimerBtn: 'Đếm giờ tập trung',
    focusTimerBtnShort: (mins: number) => `Tập trung · ${mins}p`,
    focusTimerActiveTag: 'ĐANG TẬP',
    focusTimerPausedTag: 'TẠM DỪNG',
    focusTimerReadyTag: 'SẴN SÀNG',
    focusTimerStart: 'Bắt đầu tập',
    focusTimerPause: 'Tạm dừng',
    focusTimerResume: 'Tiếp tục',
    focusTimerPlusMin: '+1 phút',
    focusTimerFinishNow: 'Hoàn thành ngay',
    focusTimerMinutesPick: (mins: number) => `${mins}p`,
    milestonesSectionTitle: 'Huy hiệu cột mốc',
    milestonesProgressPill: (unlocked: number, total: number) => `${unlocked}/${total}`,
    milestonesUnlockedBadge: 'ĐÃ MỞ KHÓA',
    milestonesLockedBadge: 'ĐANG TIẾN TỚI',
    milestonesClose: 'Đóng',
    milestoneFirstTitle: 'Bước khởi đầu',
    milestoneFirstDesc: 'Hoàn thành lượt ghi nhận thói quen đầu tiên.',
    milestoneStreak3Title: 'Nhịp 3 ngày',
    milestoneStreak3Desc: 'Duy trì chuỗi kỷ luật 3 ngày liên tiếp.',
    milestoneStreak7Title: 'Tuần lễ bền bỉ',
    milestoneStreak7Desc: 'Giữ vững nhịp sống đều đặn trọn vẹn 7 ngày.',
    milestoneStreak21Title: 'Bền bỉ 21 ngày',
    milestoneStreak21Desc: 'Biến thói quen thành phản xạ tự nhiên sau 21 ngày.',
    milestoneCheckins100Title: '100 lượt rèn luyện',
    milestoneCheckins100Desc: 'Tích lũy tổng cộng 100 lượt hoàn thành trên Kora.',
    milestoneFullDayTitle: 'Ngày trọn vẹn',
    milestoneFullDayDesc: 'Hoàn thành 100% toàn bộ thói quen trong một ngày.',
    milestonePodTitle: 'Đồng đội Kora',
    milestonePodDesc: 'Tạo hoặc tham gia ít nhất 1 nhóm tập cùng nhau.',
    milestoneUnitDays: 'NGÀY',
    milestoneUnitReps: 'LƯỢT',
    milestoneUnitDay: 'NGÀY',
    milestoneUnitPod: 'NHÓM',
    badgeUnlockHeadline: 'Mở khóa huy hiệu mới!',
    badgeUnlockSub: (name = '') =>
      name.trim()
        ? `Quá tuyệt vời ${name.trim()}! Tiếp tục giữ vững nhịp đẹp này nhé.`
        : 'Mỗi ngày đều đặn đều tạo nên kết quả lớn. Tiếp tục nhé!',
    badgeUnlockViewBtn: 'Xem huy hiệu',
    badgeUnlockHomeBtn: 'Đóng',
    badgeEarnedLabel: (dateStr: string) => `ĐẠT NGÀY: ${dateStr.toUpperCase()}`,
    badgeLockedProgress: (cur: number, target: number) => `TIẾN ĐỘ: ${cur} / ${target}`,
    badgeSheetOkBtn: 'OK',
    streakDetailTitle: 'Chi tiết chuỗi ngày',
    streakDetailSub: 'Nhịp kỷ luật hàng ngày & chuỗi từng thói quen',
    streakActiveDaysLabel: 'Chuỗi hiện tại',
    streakBestRecordLabel: 'Kỷ lục cao nhất',
    streak7DayChainTitle: 'Nhịp 7 ngày gần đây',
    streak30DayMapTitle: '30 ngày qua',
    streakPerHabitTitle: 'Chuỗi theo thói quen',
    streakKeepAliveCopy: 'Quay lại vào ngày mai để giữ ngọn lửa tiếp tục cháy nhé.',
    milestonesSeeAllBtn: 'Xem tất cả',
    milestonesPageTitle: 'Bộ sưu tập huy hiệu',
    milestonesPageSub: 'Chinh phục từng cột mốc để giữ lửa mỗi ngày',
    milestonesSummaryUnlocked: (u: number, t: number) => `Đã mở khóa ${u}/${t} huy hiệu`,
    milestoneCatStart: 'Khởi đầu & Đều đặn',
    milestoneCatStreak: 'Chuỗi kỷ luật',
    milestoneCatVolume: 'Tích lũy & Nhóm tập',
    milestoneArchitectTitle: 'Kiến tạo nhịp sống',
    milestoneArchitectDesc: 'Duy trì cùng lúc từ 3 thói quen đang tập trở lên.',
    milestoneFullDays5Title: '5 ngày trọn vẹn',
    milestoneFullDays5Desc: 'Đạt mức hoàn thành 100% cả ngày trong 5 ngày.',
    milestoneStreak14Title: 'Quán tính 14 ngày',
    milestoneStreak14Desc: 'Giữ vững nhịp kỷ luật suốt 2 tuần liên tiếp.',
    milestoneStreak30Title: 'Chinh phục 30 ngày',
    milestoneStreak30Desc: 'Cột mốc huyền thoại với chuỗi 30 ngày không đứt quãng.',
    milestoneCheckins30Title: '30 lượt bền bỉ',
    milestoneCheckins30Desc: 'Tích lũy tổng cộng 30 lượt hoàn thành trên Kora.',
    milestoneUnitHabits: 'MỤC',
    // Retention Suite: Streak Shield, Low-Energy 2-Min Mode, Micro Check-in, Ritual Stack, Weekly Story, Pod Weekly Goal
    shieldPillCount: (count: number, max: number) => `${count}/${max} Lá chắn`,
    shieldSectionTitle: 'Lá chắn giữ chuỗi',
    shieldSectionSub: 'Mỗi mốc chuỗi 7 ngày tặng 1 lá chắn (tối đa 2) để bảo vệ 1 ngày lỡ nhịp.',
    shieldProtectBannerTitle: 'Hôm qua bạn lỡ nhịp một chút?',
    shieldProtectBannerBody: (count: number) =>
      `Dùng 1 Lá chắn (còn ${count}) để giữ trọn chuỗi thay vì phải bắt đầu lại từ đầu.`,
    shieldProtectCta: 'Dùng Lá chắn giữ chuỗi',
    shieldProtectedDayPill: 'Đã bảo vệ',
    shieldActivatedToast: (name: string) =>
      name.trim()
        ? `Đã kích hoạt Lá chắn cho ${name.trim()} — chuỗi của bạn vẫn an toàn!`
        : 'Đã kích hoạt Lá chắn — chuỗi kỷ luật của bạn vẫn được giữ nguyên!',
    shieldEarnedNotifTitle: 'Nhận thêm Lá chắn giữ chuỗi!',
    shieldEarnedNotifBody: (streak: number) =>
      `Chạm mốc chuỗi ${streak} ngày — bạn vừa được tặng thêm +1 Lá chắn bảo vệ.`,
    liteModeTitle: 'Chế độ 2 phút (Ngày nhẹ nhàng)',
    liteModeDesc: 'Chỉ làm phiên bản tối giản khoảng 2 phút để giữ nhịp mà không áp lực.',
    liteModeCta: 'Hoàn thành nhẹ (2 phút)',
    liteModeQuickAction: 'Làm bản nhẹ 2 phút',
    liteModeBadge: 'Nhịp 2p',
    liteLabelField: 'Phiên bản tối giản 2 phút (tùy chọn)',
    liteLabelPlaceholder: 'VD: Đọc đúng 2 trang để giữ nhịp',
    liteCompletedToast: (habit: string, name: string) =>
      name.trim()
        ? `Tuyệt vời ${name.trim()} — giữ được nhịp "${habit}" bằng bước nhẹ 2 phút!`
        : `Giữ nhịp nhẹ nhàng với "${habit}" thành công!`,
    moodCheckinPrompt: 'Bạn thấy thế nào sau bước này?',
    moodEnergized: 'Hứng khởi',
    moodCalm: 'Nhẹ nhàng',
    moodTired: 'Hơi đuối',
    moodNotePlaceholder: 'Ghi nhanh 1 dòng cảm nhận (không bắt buộc)...',
    moodSavedToast: 'Đã lưu cảm xúc vào nhịp của bạn.',
    moodInsightTitle: 'Cảm xúc & Nhịp hoàn thành',
    moodInsightEmpty: 'Chọn nhanh cảm xúc sau khi hoàn thành để Kora tìm ra thói quen giúp bạn lên tinh thần nhất.',
    moodInsightBestHabit: (habit: string, pct: number) =>
      `Điểm tựa tích cực: những ngày gắn với "${habit}" đạt trung bình ${pct}% hoàn thành.`,
    moodInsightAvgLine: (energizedPct: number, calmPct: number, count: number) =>
      `${count} lượt phản chiếu · Những hôm tích cực đạt trung bình ${Math.max(energizedPct, calmPct)}% ngày.`,
    stackAfterLabel: 'Neo sau thói quen (tùy chọn)',
    stackAfterNone: 'Thực hiện độc lập',
    ritualLaunchBtn: (count: number, mins: number) =>
      `Bắt đầu chuỗi nhịp · ${count} việc (~${mins}p)`,
    ritualTitle: 'Chuỗi nhịp liên tiếp',
    ritualStepLabel: (step: number, total: number) => `Bước ${step} / ${total}`,
    ritualCompleteAndNext: 'Xong & Sang bước tiếp',
    ritualCompleteLast: 'Hoàn tất chuỗi nhịp',
    ritualSkipStep: 'Để sau',
    ritualFinishedTitle: 'Hoàn thành chuỗi nhịp!',
    ritualFinishedSub: (count: number) => `Bạn vừa đi trọn mạch ${count} thói quen thật nhẹ nhàng.`,
    weeklyStoryBtn: 'Story tuần',
    weeklyStoryTitle: 'Nhìn lại tuần qua',
    weeklyStorySub: 'Thiệp tổng kết 7 ngày',
    weeklyStorySlide1Title: 'Nhịp 7 ngày qua',
    weeklyStorySlide1Lead: (pct: number, checkins: number) =>
      `Đạt ${pct}% trung bình với ${checkins} lượt hoàn thành trong tuần này.`,
    weeklyStorySlide2Title: 'Tâm điểm & Thời gian',
    weeklyStorySlide2Minutes: (mins: number) => `${mins} phút đầu tư cho bản thân`,
    weeklyStorySlide3Title: 'Huy hiệu & Tuần mới',
    weeklyStorySlide3Msg: (name: string) =>
      name.trim()
        ? `${name.trim()} ơi, giữ bước nhỏ đều đặn mỗi ngày nhé — mọi nỗ lực đều đang tích lũy.`
        : 'Giữ bước nhỏ đều đặn mỗi ngày nhé — mọi nỗ lực thầm lặng đều đáng giá.',
    weeklyStoryDownloadBtn: 'Tải thiệp PNG',
    weeklyStoryShareBtn: 'Chia sẻ Story',
    weeklyStoryDownloaded: 'Đã tải xuống ảnh Weekly Story.',
    podWeeklyGoalTitle: 'Thử thách tuần của nhóm',
    podWeeklyGoalSub: (pct: number, targetPct: number) =>
      `Đạt ${pct}% / mục tiêu ${targetPct}% lượt tập tuần này`,
    podNudgeBtn: 'Gửi hơi ấm',
    podNudgedPill: 'Đã gửi cổ vũ',
    podNudgeToast: (member: string) => `Đã gửi hơi ấm động viên tới ${member}.`,
    // Atomic Habits & Autonomy
    onbMaxLimitToast: 'Mới bắt đầu chỉ nên giữ tối đa 3 thói quen để chắc chắn theo kịp mỗi ngày nhé!',
    benefitLabel: 'Kết quả thực tế (Tôi được gì?)',
    benefitPlaceholder: 'VD: Đầu óc tỉnh táo, ngủ sâu & khỏe hơn',
    benefitCardTitle: 'Giá trị bạn nhận được',
    compounding30dMins: (mins: number) =>
      `Tích lũy 30 ngày: +${mins} phút (${(mins / 60).toFixed(1)} giờ) đầu tư cho chính mình`,
    compounding30dReps: (reps: number, unit: string) =>
      `Tích lũy 30 ngày: +${reps} ${unit} bền bỉ mỗi ngày`,
    atomicIdentityCue: 'Mỗi lần hoàn thành là một phiếu bầu cho phiên bản kỷ luật hơn của chính bạn.',
    activeLimitTitle: 'Đã đủ 3 thói quen đang tập',
    activeLimitBody:
      'Kora giới hạn tối đa 3 thói quen cùng lúc theo triết lý Atomic Habits. Hãy đưa 1 việc qua Thử thách tự lập & Tốt nghiệp, hoặc tạm dừng bớt để mở slot mới.',
    activeLimitCta: 'Mở danh sách Thói quen',
    tabMastered: 'Đã thành thói quen',
    noMasteredHabits: 'Chưa có thói quen nào tốt nghiệp',
    noMasteredHabitsSub:
      'Khi thói quen đã vào nếp, hãy thử tắt thông báo 7 ngày để kiểm chứng bạn đã làm được mà không cần app nhắc — khi đạt, slot tập mới sẽ mở ra.',
    autonomySectionTitle: 'Thử thách tự lập (Không cần nhắc)',
    autonomyBuildingDesc:
      'Thử tắt nhắc giờ trong 7 ngày để xem bạn có tự nhớ thực hiện mà không phụ thuộc thông báo của app không nhé.',
    autonomyStartBtn: 'Tắt nhắc · Thử thách tự lập 7 ngày',
    autonomyActiveProgress: (done: number, target: number) =>
      `Tự lập không nhắc giờ: ${done}/${target} ngày`,
    autonomyReadyGraduate:
      'Bạn đã tự thực hiện đều đặn mà không cần app nhắc! Xác nhận tốt nghiệp để mở slot tập thói quen mới.',
    autonomyGraduateBtn: 'Đã thành thói quen · Mở slot mới',
    autonomyMasteredTitle: 'Đã thành thói quen tự nhiên',
    autonomyMasteredDesc:
      'Thói quen này đã ăn vào nếp sống của bạn (tắt nhắc giờ và không còn chiếm 3 slot Đang tập).',
    autonomyReactivateBtn: 'Đưa về Đang tập',
    autonomyBadgeShort: (d: number, t: number) => `Tự lập ${d}/${t}d`,
    masteredBadgePill: 'Tự nhiên',
    toastAutonomyStarted: (name: string) =>
      `Đã tắt thông báo cho "${name}" — bắt đầu 7 ngày tự lập!`,
    toastGraduated: (name: string, userName = '') =>
      userName.trim()
        ? `Chúc mừng ${userName.trim()}! "${name}" đã thành thói quen của riêng bạn — bạn vừa mở 1 slot mới.`
        : `"${name}" đã tốt nghiệp thành thói quen tự nhiên — mở 1 slot tập mới!`,
    toastReactivated: (name: string) => `Đã đưa "${name}" trở lại danh sách Đang tập.`,
    notifSoundLabel: 'Âm thanh thông báo Kora',
    notifSoundSub: 'Chuông ấm nhẹ chỉ phát khi có nhắc nhở (không phát lúc bấm trong app)',
    notifSoundTestBtn: 'Nghe thử',
    toastNotifSoundOn: 'Đã bật âm thanh thông báo Kora',
    toastNotifSoundOff: 'Đã tắt âm thanh thông báo',
    soundKalimbaLabel: 'Kalimba · 3 nốt',
    soundDewdropLabel: 'Giọt sương · 4 nốt',
    soundWindchimeLabel: 'Chuông gió · 4 nốt',
    soundMarimbaLabel: 'Bình minh · 4 nốt',
    atomicQuoteKicker: 'ATOMIC HABITS · HÔM NAY',
    templateDetailDescLabel: 'Cách thực hiện',
    templateDetailAddBtn: 'Thêm vào Đang tập',
    templateDetailAlreadyAdded: 'Đã có trong Đang tập',
    // Expanded Maintenance Milestones & Progression Chart
    milestonesRoadmapTitle: 'Biểu đồ lộ trình duy trì',
    milestonesRoadmapSub: 'Các mốc chuỗi ngày từ lúc khởi đầu tới khi thành phản xạ tự động',
    milestonesNextTarget: (label: string, left: number) =>
      `Còn ${left} bước nữa chạm "${label}"`,
    milestonesFilterAll: 'Tất cả',
    milestonesFilterUnlocked: 'Đã đạt',
    milestonesFilterLocked: 'Chưa đạt',
    milestoneCatResilience: 'Kiên cường & Không bỏ cuộc',
    milestoneCatMastery: 'Tự lập & Làm chủ thói quen',
    milestoneCatRhythm: 'Nhịp sinh học & Tích lũy',
    milestoneUnitTimes: 'LẦN',
    milestoneFullDays15Title: '15 ngày trọn vẹn',
    milestoneFullDays15Desc: 'Hoàn thành 100% toàn bộ thói quen trong 15 ngày.',
    milestoneFullDays30Title: 'Tháng vàng trọn vẹn',
    milestoneFullDays30Desc: 'Đạt mốc 30 ngày hoàn thành 100% trên Kora.',
    milestoneStreak66Title: 'Tự động hóa 66 ngày',
    milestoneStreak66Desc: 'Chạm mốc khoa học 66 ngày khi thói quen trở thành phản xạ tự nhiên.',
    milestoneStreak100Title: 'Kỷ lục 100 ngày',
    milestoneStreak100Desc: 'Giữ vững chuỗi kỷ luật 100 ngày không đứt quãng.',
    milestoneLite3Title: 'Quy tắc 2 phút',
    milestoneLite3Desc: 'Giữ nhịp 3 lần bằng phiên bản nhẹ 2 phút trong ngày bận/mệt.',
    milestoneLite10Title: 'Bền bỉ ngày mệt',
    milestoneLite10Desc: 'Hoàn thành 10 lần bản nhẹ 2 phút thay vì bỏ cuộc giữa chừng.',
    milestoneBounceBackTitle: 'Không lỡ 2 ngày',
    milestoneBounceBackDesc: 'Quay lại hoàn thành ngay hôm sau sau một ngày lỡ nhịp.',
    milestoneShieldUsedTitle: 'Lá chắn vững vàng',
    milestoneShieldUsedDesc: 'Dùng Lá chắn bảo vệ để giữ vững chuỗi kỷ luật thành công.',
    milestoneReflect7Title: 'Lắng nghe bản thân',
    milestoneReflect7Desc: 'Ghi nhận 7 lần cảm xúc sau khi hoàn thành thói quen.',
    milestoneAutonomyStartTitle: 'Dám thử tự lập',
    milestoneAutonomyStartDesc: 'Chủ động tắt nhắc giờ để bắt đầu 7 ngày tự lập không phụ thuộc app.',
    milestoneMastered1Title: 'Làm chủ 1 thói quen',
    milestoneMastered1Desc: 'Tốt nghiệp 1 thói quen thành phản xạ tự nhiên và mở slot tập mới.',
    milestoneMastered3Title: 'Nghệ nhân kỷ luật',
    milestoneMastered3Desc: 'Tốt nghiệp trọn vẹn 3 thói quen tự nhiên trên Kora.',
    milestoneMorning10Title: 'Chào bình minh',
    milestoneMorning10Desc: 'Hoàn thành 10 lượt thói quen trong khung Buổi sáng.',
    milestoneEvening10Title: 'Khép ngày an yên',
    milestoneEvening10Desc: 'Hoàn thành 10 lượt thói quen thư giãn Buổi tối.',
    milestoneWeekend4Title: 'Không nghỉ cuối tuần',
    milestoneWeekend4Desc: 'Giữ nhịp hoàn thành thói quen qua 4 ngày cuối tuần (T7/CN).',
    milestoneCheckins365Title: 'Một năm kỷ luật',
    milestoneCheckins365Desc: 'Tích lũy 365 lượt hoàn thành thói quen trên Kora.',
    toastLanguageChanged: 'Đã chuyển sang Tiếng Việt',
    languageVi: 'Tiếng Việt',
    languageEn: 'English',
    accountQuietGroupCaption: 'Đồng hành cùng Kora',
    coffeeRowTitle: 'Ủng hộ mình 1 ly cà phê',
    coffeeRowSub: 'Tiếp thêm chút động lực để Kora luôn miễn phí & dịu nhẹ',
    coffeeModalTitle: 'Ủng hộ mình 1 ly cà phê',
    coffeeModalBody: (name: string) =>
      name
        ? `Cảm ơn ${name} đã đồng hành cùng Kora mỗi ngày. Kora được mình tự phát triển và giữ hoàn toàn không quảng cáo — nếu ứng dụng giúp ích cho nhịp sống của bạn, một ly cà phê nhỏ sẽ là nguồn động viên rất ấm áp.`
        : 'Cảm ơn bạn đã đồng hành cùng Kora mỗi ngày. Kora được mình tự phát triển và giữ hoàn toàn không quảng cáo — nếu ứng dụng giúp ích cho nhịp sống của bạn, một ly cà phê nhỏ sẽ là nguồn động viên rất ấm áp.',
    coffeeTierOne: '1 ly · 25k',
    coffeeTierTwo: '2 ly · 50k',
    coffeeTierThree: 'Tiếp sức · 100k',
    coffeeOpenLinkBtn: 'Mở trang Buy Me a Coffee',
    coffeeCopyLinkBtn: 'Sao chép liên kết ủng hộ',
    coffeeBankLabel: 'Chuyển khoản nhanh',
    coffeeCopyAccountBtn: 'Sao chép',
    coffeeCopiedToast: 'Đã sao chép vào bộ nhớ tạm',
    coffeeFootnote: 'Hoàn toàn tùy tâm — Kora vẫn luôn miễn phí với bạn.',
    reviewRowTitle: 'Gửi đánh giá & góp ý',
    reviewRowSub: 'Chia sẻ vài dòng cảm nhận để Kora hoàn thiện hơn',
    reviewRowRatedSub: (stars: number) => `Bạn đã đánh giá ${stars}/5 ★ · Chạm để chỉnh sửa`,
    reviewModalTitle: 'Gửi đánh giá trang',
    reviewModalBody: (name: string) =>
      name
        ? `${name} thấy trải nghiệm trên Kora thế nào? Một vài góp ý nhỏ sẽ giúp mình chăm chút sản phẩm tốt hơn mỗi ngày.`
        : 'Bạn thấy trải nghiệm trên Kora thế nào? Một vài góp ý nhỏ sẽ giúp mình chăm chút sản phẩm tốt hơn mỗi ngày.',
    reviewRating1: 'Cần cải thiện nhiều',
    reviewRating2: 'Tạm ổn',
    reviewRating3: 'Khá hài lòng',
    reviewRating4: 'Rất thích',
    reviewRating5: 'Tuyệt vời!',
    reviewQuickTagsLabel: 'Điều bạn ấn tượng (không bắt buộc)',
    reviewTagEasy: 'Dễ sử dụng',
    reviewTagCalm: 'Giao diện dịu mắt',
    reviewTagStreak: 'Giữ chuỗi tốt',
    reviewTagFeature: 'Góp ý tính năng',
    reviewNoteLabel: 'Lời nhắn ngắn (không bắt buộc)',
    reviewNotePlaceholder: 'Điều bạn thích nhất hoặc muốn Kora cải thiện thêm...',
    reviewSubmitBtn: 'Gửi đánh giá',
    reviewUpdateBtn: 'Cập nhật đánh giá',
    reviewThankYouToast: (name: string) =>
      name ? `Cảm ơn ${name} đã gửi đánh giá cho Kora!` : 'Cảm ơn bạn đã gửi đánh giá cho Kora!',
  },
} as const;

export type TranslationDict = (typeof I18N)['en'];

export function getDict(lang: Language) {
  return I18N[lang] ?? I18N.vi;
}

export function getTimeOfDayLabel(lang: Language, tod: TimeOfDay): string {
  return getDict(lang)[tod];
}

export function getFocusGoalLabel(lang: Language, goal: FocusGoal): string {
  const dict = getDict(lang);
  switch (goal) {
    case 'health':
      return dict.goalHealth;
    case 'focus':
      return dict.goalFocus;
    case 'mindfulness':
      return dict.goalMindfulness;
    default:
      return dict.goalBalance;
  }
}

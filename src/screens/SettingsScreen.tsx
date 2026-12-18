import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Languages,
  Layers,
  Monitor,
  Moon,
  RotateCcw,
  Send,
  Sun,
  Trash2,
  Upload,
  Vibrate,
  X,
} from 'lucide-react-native';
import { KoraSwitch } from '../components/KoraSwitch';
import { getDict } from '../i18n/translations';
import { useKora } from '../store/useKoraStore';
import {
  FONTS,
  RADII,
  WEB_EASE_TRANSITION,
  getGlassCardStyle,
  getOutlinedBrandStyle,
} from '../theme/tokens';
import { Language, ThemeMode } from '../types/habit';

interface SettingsScreenProps {
  onBack?: () => void;
}

const PRESET_REMINDER_TIMES = ['07:00', '08:00', '09:00', '20:00', '21:00'];

const WEB_OUTLINE_NONE =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined;

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
  const {
    state,
    theme,
    nextReminder,
    setThemeMode,
    toggleLiquidGlass,
    toggleNotifications,
    triggerTestReminder,
    toggleHaptics,
    setLanguage,
    setReminderTime,
    exportBackupJson,
    importBackupJson,
    exportCalendarIcs,
    replayOnboarding,
    clearAllData,
    showToast,
    webPushStatus,
    enableBackgroundPush,
    disableBackgroundPush,
    testBackgroundPush,
  } = useKora();

  const dict = getDict(state.settings.language);
  const glassCard = getGlassCardStyle(theme);

  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [backupTab, setBackupTab] = useState<'export' | 'import'>('export');
  const [importPayload, setImportPayload] = useState('');
  const [clearModalOpen, setClearModalOpen] = useState(false);

  const exportJsonText = useMemo(
    () => (backupModalOpen ? exportBackupJson() : ''),
    [backupModalOpen, exportBackupJson]
  );

  const openBackupModal = (tab: 'export' | 'import') => {
    setBackupTab(tab);
    setImportPayload('');
    setBackupModalOpen(true);
  };

  const handleDownloadJson = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    try {
      const blob = new Blob([exportJsonText], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kora-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(dict.toastBackupExported);
    } catch {
      showToast(dict.toastBackupInvalid);
    }
  };

  const handleCopyJson = async () => {
    try {
      if (
        Platform.OS === 'web' &&
        typeof navigator !== 'undefined' &&
        navigator.clipboard
      ) {
        await navigator.clipboard.writeText(exportJsonText);
        showToast(dict.toastBackupCopied);
      } else {
        showToast(dict.toastBackupInvalid);
      }
    } catch {
      showToast(dict.toastBackupInvalid);
    }
  };

  const handleImportSubmit = () => {
    const trimmed = importPayload.trim();
    if (!trimmed) {
      showToast(dict.toastBackupInvalid);
      return;
    }
    const ok = importBackupJson(trimmed);
    if (ok) {
      setBackupModalOpen(false);
      setImportPayload('');
    }
  };

  const themeOptions: {
    mode: ThemeMode;
    label: string;
    Icon: typeof Sun;
  }[] = [
    { mode: 'system', label: dict.themeSystem, Icon: Monitor },
    { mode: 'light', label: dict.themeLight, Icon: Sun },
    { mode: 'dark', label: dict.themeDark, Icon: Moon },
  ];

  const langOptions: { code: Language; label: string }[] = [
    { code: 'vi', label: 'Tiếng Việt' },
    { code: 'en', label: 'English' },
  ];

  const reminderSubtitle =
    state.settings.notificationsEnabled && nextReminder
      ? `${dict.nextReminderPrefix} ${nextReminder.habit.name} · ${nextReminder.time}`
      : dict.notificationsSub;

  const webPushSubText =
    webPushStatus === 'subscribed'
      ? dict.webPushSubActive
      : webPushStatus === 'denied'
      ? dict.webPushSubDenied
      : dict.webPushSubReady;

  const iconBoxBg = theme.surfaceSubtle;
  const dangerSoftBg = theme.isDark
    ? 'rgba(251, 113, 133, 0.14)'
    : 'rgba(225, 29, 72, 0.08)';

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Centered Back Header (Reference Image 3) */}
      <View style={styles.headerBar}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityLabel={dict.backToAccount}
            style={({ pressed }) => [
              styles.backCircleBtn,
              WEB_EASE_TRANSITION,
              WEB_OUTLINE_NONE,
              !theme.isDark && !theme.isGlass && styles.cardShadow,
              {
                backgroundColor: theme.card,
                borderColor: theme.lineMuted,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <ChevronLeft size={20} color={theme.textPrimary} strokeWidth={2.2} />
          </Pressable>
        ) : (
          <View style={styles.headerSpacer} />
        )}
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
          {dict.settingsTitle}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Group 1: General & Appearance (label outside card) */}
      <Text style={[styles.groupHeader, { color: theme.textSecondary }]}>
        {dict.settingsGroupGeneral}
      </Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.card, borderColor: theme.lineMuted },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        {/* Appearance / Theme */}
        <View style={styles.rowContainer}>
          <View style={styles.rowMain}>
            <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
              <Sun size={16} color={theme.brand} strokeWidth={2.1} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                {dict.themeLabel}
              </Text>
            </View>
          </View>
          <View style={styles.chipGroupWrap}>
            {themeOptions.map(({ mode, label, Icon }) => {
              const active = state.settings.themeMode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => setThemeMode(mode)}
                  style={({ pressed }) => [
                    styles.choiceChip,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    active
                      ? getOutlinedBrandStyle(theme)
                      : {
                          backgroundColor: theme.surfaceSubtle,
                          borderColor: 'transparent',
                        },
                    pressed && styles.pressedFade,
                  ]}
                >
                  <Icon
                    size={13}
                    color={active ? theme.brand : theme.textSecondary}
                    strokeWidth={2.1}
                  />
                  <Text
                    style={[
                      styles.choiceChipText,
                      {
                        color: active ? theme.brand : theme.textSecondary,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
        />

        {/* Liquid Glass */}
        <View style={styles.rowInline}>
          <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
            <Layers size={16} color={theme.brand} strokeWidth={2.1} />
          </View>
          <View style={styles.rowTextWrap}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.liquidGlass}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {dict.liquidGlassSub}
            </Text>
          </View>
          <KoraSwitch
            value={state.settings.liquidGlass}
            onValueChange={toggleLiquidGlass}
            theme={theme}
          />
        </View>

        <View
          style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
        />

        {/* Haptics */}
        <View style={styles.rowInline}>
          <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
            <Vibrate size={16} color={theme.brand} strokeWidth={2.1} />
          </View>
          <View style={styles.rowTextWrap}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.haptics}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {dict.hapticsSub}
            </Text>
          </View>
          <KoraSwitch
            value={state.settings.hapticsEnabled}
            onValueChange={toggleHaptics}
            theme={theme}
          />
        </View>

        <View
          style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
        />

        {/* Language */}
        <View style={styles.rowContainer}>
          <View style={styles.rowMain}>
            <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
              <Languages size={16} color={theme.brand} strokeWidth={2.1} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                {dict.language}
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {dict.languageSub}
              </Text>
            </View>
          </View>
          <View style={styles.chipGroupWrap}>
            {langOptions.map(({ code, label }) => {
              const active = state.settings.language === code;
              return (
                <Pressable
                  key={code}
                  onPress={() => setLanguage(code)}
                  style={({ pressed }) => [
                    styles.choiceChip,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    active
                      ? getOutlinedBrandStyle(theme)
                      : {
                          backgroundColor: theme.surfaceSubtle,
                          borderColor: 'transparent',
                        },
                    pressed && styles.pressedFade,
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceChipText,
                      {
                        color: active ? theme.brand : theme.textSecondary,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Group 2: Reminders & Schedule */}
      <Text style={[styles.groupHeader, { color: theme.textSecondary }]}>
        {dict.settingsGroupReminders}
      </Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.card, borderColor: theme.lineMuted },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        {/* Timed Notifications */}
        <View style={styles.rowInline}>
          <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
            <Bell size={16} color={theme.brand} strokeWidth={2.1} />
          </View>
          <View style={styles.rowTextWrap}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.notificationsLabel}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {reminderSubtitle}
            </Text>
          </View>
          <View style={styles.inlineActions}>
            <Pressable
              onPress={triggerTestReminder}
              style={({ pressed }) => [
                styles.miniOutlineBtn,
                WEB_EASE_TRANSITION,
                WEB_OUTLINE_NONE,
                getOutlinedBrandStyle(theme),
                pressed && styles.pressedFade,
              ]}
            >
              <Text style={[styles.miniOutlineText, { color: theme.brand }]}>
                {dict.testReminderBtn}
              </Text>
            </Pressable>
            <KoraSwitch
              value={state.settings.notificationsEnabled}
              onValueChange={toggleNotifications}
              theme={theme}
            />
          </View>
        </View>

        <View
          style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
        />

        {/* Background Web Push */}
        <View style={styles.rowInline}>
          <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
            <Send size={16} color={theme.brand} strokeWidth={2.1} />
          </View>
          <View style={styles.rowTextWrap}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.webPushTitle}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {webPushSubText}
            </Text>
          </View>
          <View style={styles.inlineActions}>
            {webPushStatus === 'subscribed' ? (
              <>
                <Pressable
                  onPress={() => {
                    void testBackgroundPush();
                  }}
                  style={({ pressed }) => [
                    styles.miniOutlineBtn,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    getOutlinedBrandStyle(theme),
                    pressed && styles.pressedFade,
                  ]}
                >
                  <Text style={[styles.miniOutlineText, { color: theme.brand }]}>
                    {dict.webPushTestBtn}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    void disableBackgroundPush();
                  }}
                  style={({ pressed }) => [
                    styles.miniGhostBtn,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    { backgroundColor: theme.surfaceSubtle },
                    pressed && styles.pressedFade,
                  ]}
                >
                  <Text
                    style={[
                      styles.miniOutlineText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {dict.webPushDisableBtn}
                  </Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                onPress={() => {
                  void enableBackgroundPush();
                }}
                disabled={webPushStatus === 'unsupported'}
                style={({ pressed }) => [
                  styles.miniOutlineBtn,
                  WEB_EASE_TRANSITION,
                  WEB_OUTLINE_NONE,
                  getOutlinedBrandStyle(theme),
                  webPushStatus === 'unsupported' && { opacity: 0.45 },
                  pressed && styles.pressedFade,
                ]}
              >
                <Text style={[styles.miniOutlineText, { color: theme.brand }]}>
                  {dict.webPushEnableBtn}
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        <View
          style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
        />

        {/* Primary Reminder Time */}
        <View style={styles.rowContainer}>
          <View style={styles.rowMain}>
            <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
              <Clock size={16} color={theme.brand} strokeWidth={2.1} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                {dict.reminder}
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {dict.reminderSub}
              </Text>
            </View>
          </View>
          <View style={styles.chipGroupWrap}>
            {PRESET_REMINDER_TIMES.map((timeStr) => {
              const active = state.settings.reminderTime === timeStr;
              return (
                <Pressable
                  key={timeStr}
                  onPress={() => setReminderTime(timeStr)}
                  style={({ pressed }) => [
                    styles.choiceChip,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    active
                      ? getOutlinedBrandStyle(theme)
                      : {
                          backgroundColor: theme.surfaceSubtle,
                          borderColor: 'transparent',
                        },
                    pressed && styles.pressedFade,
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceChipText,
                      {
                        color: active ? theme.brand : theme.textSecondary,
                      },
                    ]}
                  >
                    {timeStr}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
        />

        {/* Export Calendar (.ics) */}
        <Pressable
          onPress={exportCalendarIcs}
          style={({ pressed }) => [
            styles.rowInline,
            WEB_EASE_TRANSITION,
            WEB_OUTLINE_NONE,
            pressed && { backgroundColor: theme.surfaceSubtle },
          ]}
        >
          <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
            <Calendar size={16} color={theme.brand} strokeWidth={2.1} />
          </View>
          <View style={styles.rowTextWrap}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.exportCalendarBtn}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {dict.exportCalendarSub}
            </Text>
          </View>
          <View style={[styles.miniOutlineBtn, getOutlinedBrandStyle(theme)]}>
            <Text style={[styles.miniOutlineText, { color: theme.brand }]}>
              {dict.exportBtn}
            </Text>
          </View>
        </Pressable>
      </View>

      {/* Group 3: Data & System */}
      <Text style={[styles.groupHeader, { color: theme.textSecondary }]}>
        {dict.settingsGroupData}
      </Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.card, borderColor: theme.lineMuted },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        {/* Export Backup */}
        <Pressable
          onPress={() => openBackupModal('export')}
          style={({ pressed }) => [
            styles.rowInline,
            WEB_EASE_TRANSITION,
            WEB_OUTLINE_NONE,
            pressed && { backgroundColor: theme.surfaceSubtle },
          ]}
        >
          <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
            <Download size={16} color={theme.brand} strokeWidth={2.1} />
          </View>
          <View style={styles.rowTextWrap}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.exportBackup}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {dict.exportBackupSub}
            </Text>
          </View>
          <ChevronRight size={17} color={theme.textSecondary} strokeWidth={2} />
        </Pressable>

        <View
          style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
        />

        {/* Import Backup */}
        <Pressable
          onPress={() => openBackupModal('import')}
          style={({ pressed }) => [
            styles.rowInline,
            WEB_EASE_TRANSITION,
            WEB_OUTLINE_NONE,
            pressed && { backgroundColor: theme.surfaceSubtle },
          ]}
        >
          <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
            <Upload size={16} color={theme.brand} strokeWidth={2.1} />
          </View>
          <View style={styles.rowTextWrap}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.importBackup}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {dict.importBackupSub}
            </Text>
          </View>
          <ChevronRight size={17} color={theme.textSecondary} strokeWidth={2} />
        </Pressable>

        <View
          style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
        />

        {/* Replay Onboarding */}
        <Pressable
          onPress={replayOnboarding}
          style={({ pressed }) => [
            styles.rowInline,
            WEB_EASE_TRANSITION,
            WEB_OUTLINE_NONE,
            pressed && { backgroundColor: theme.surfaceSubtle },
          ]}
        >
          <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
            <RotateCcw size={16} color={theme.brand} strokeWidth={2.1} />
          </View>
          <View style={styles.rowTextWrap}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.replayOnboarding}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {dict.replayOnboardingSub}
            </Text>
          </View>
          <ChevronRight size={17} color={theme.textSecondary} strokeWidth={2} />
        </Pressable>

        <View
          style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
        />

        {/* Clear All Data */}
        <Pressable
          onPress={() => setClearModalOpen(true)}
          style={({ pressed }) => [
            styles.rowInline,
            WEB_EASE_TRANSITION,
            WEB_OUTLINE_NONE,
            pressed && { backgroundColor: dangerSoftBg },
          ]}
        >
          <View style={[styles.iconBox, { backgroundColor: dangerSoftBg }]}>
            <Trash2 size={16} color={theme.danger} strokeWidth={2.1} />
          </View>
          <View style={styles.rowTextWrap}>
            <Text style={[styles.rowTitle, { color: theme.danger }]}>
              {dict.clearAllData}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {dict.clearAllDataSub}
            </Text>
          </View>
          <ChevronRight size={17} color={theme.danger} strokeWidth={2} />
        </Pressable>
      </View>

      <Text style={[styles.taglineText, { color: theme.textSecondary }]}>
        {dict.tagline}
      </Text>

      {/* Backup / Restore Modal */}
      <Modal
        visible={backupModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setBackupModalOpen(false)}
      >
        <Pressable
          style={styles.backdropCenter}
          onPress={() => setBackupModalOpen(false)}
        >
          <Pressable
            style={[
              styles.modalCard,
              !theme.isDark && styles.cardShadow,
              { backgroundColor: theme.card, borderColor: theme.lineMuted },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                {dict.backupModalTitle}
              </Text>
              <Pressable
                onPress={() => setBackupModalOpen(false)}
                style={[
                  styles.modalCloseBtn,
                  WEB_OUTLINE_NONE,
                  { backgroundColor: theme.surfaceSubtle },
                ]}
              >
                <X size={17} color={theme.textSecondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            <View
              style={[
                styles.modalTabRow,
                { backgroundColor: theme.surfaceSubtle },
              ]}
            >
              <Pressable
                onPress={() => setBackupTab('export')}
                style={[
                  styles.modalTabBtn,
                  WEB_OUTLINE_NONE,
                  backupTab === 'export' && { backgroundColor: theme.card },
                ]}
              >
                <Text
                  style={[
                    styles.modalTabText,
                    {
                      color:
                        backupTab === 'export'
                          ? theme.brand
                          : theme.textSecondary,
                    },
                  ]}
                >
                  {dict.backupExportTab}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setBackupTab('import')}
                style={[
                  styles.modalTabBtn,
                  WEB_OUTLINE_NONE,
                  backupTab === 'import' && { backgroundColor: theme.card },
                ]}
              >
                <Text
                  style={[
                    styles.modalTabText,
                    {
                      color:
                        backupTab === 'import'
                          ? theme.brand
                          : theme.textSecondary,
                    },
                  ]}
                >
                  {dict.backupImportTab}
                </Text>
              </Pressable>
            </View>

            {backupTab === 'export' ? (
              <View style={styles.modalBody}>
                <Text
                  style={[styles.modalHint, { color: theme.textSecondary }]}
                >
                  {dict.backupCopyHint}
                </Text>
                <TextInput
                  multiline
                  editable={false}
                  value={exportJsonText}
                  style={[
                    styles.jsonBox,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      color: theme.textPrimary,
                    },
                  ]}
                />
                <View style={styles.modalBtnRow}>
                  {Platform.OS === 'web' && (
                    <Pressable
                      onPress={handleDownloadJson}
                      style={({ pressed }) => [
                        styles.modalPrimaryBtn,
                        WEB_EASE_TRANSITION,
                        WEB_OUTLINE_NONE,
                        {
                          backgroundColor: theme.brand,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                    >
                      <Download size={15} color="#FFFFFF" strokeWidth={2.2} />
                      <Text style={styles.modalPrimaryText}>
                        {dict.backupDownloadBtn}
                      </Text>
                    </Pressable>
                  )}
                  <Pressable
                    onPress={handleCopyJson}
                    style={({ pressed }) => [
                      styles.modalSecondaryBtn,
                      WEB_EASE_TRANSITION,
                      WEB_OUTLINE_NONE,
                      getOutlinedBrandStyle(theme),
                      { opacity: pressed ? 0.78 : 1 },
                    ]}
                  >
                    <Copy size={15} color={theme.brand} strokeWidth={2.2} />
                    <Text
                      style={[
                        styles.modalSecondaryText,
                        { color: theme.brand },
                      ]}
                    >
                      {dict.backupCopyBtn}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.modalBody}>
                <Text
                  style={[styles.modalHint, { color: theme.textSecondary }]}
                >
                  {dict.backupImportHint}
                </Text>
                <TextInput
                  multiline
                  value={importPayload}
                  onChangeText={setImportPayload}
                  placeholder={dict.backupImportPlaceholder}
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.jsonBox,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      color: theme.textPrimary,
                    },
                  ]}
                />
                <Pressable
                  onPress={handleImportSubmit}
                  style={({ pressed }) => [
                    styles.modalPrimaryBtn,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    {
                      backgroundColor: theme.brand,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Upload size={15} color="#FFFFFF" strokeWidth={2.2} />
                  <Text style={styles.modalPrimaryText}>
                    {dict.backupImportAction}
                  </Text>
                </Pressable>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Clear All Data Confirmation Modal */}
      <Modal
        visible={clearModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setClearModalOpen(false)}
      >
        <Pressable
          style={styles.backdropCenter}
          onPress={() => setClearModalOpen(false)}
        >
          <Pressable
            style={[
              styles.confirmCard,
              !theme.isDark && styles.cardShadow,
              { backgroundColor: theme.card, borderColor: theme.lineMuted },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
              {dict.clearConfirmTitle}
            </Text>
            <Text style={[styles.modalHint, { color: theme.textSecondary }]}>
              {dict.clearConfirmSub}
            </Text>
            <View style={styles.modalBtnRow}>
              <Pressable
                onPress={() => setClearModalOpen(false)}
                style={[
                  styles.modalSecondaryBtn,
                  WEB_OUTLINE_NONE,
                  { backgroundColor: theme.surfaceSubtle },
                ]}
              >
                <Text
                  style={[
                    styles.modalSecondaryText,
                    { color: theme.textPrimary },
                  ]}
                >
                  {dict.cancelBtn}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setClearModalOpen(false);
                  clearAllData();
                }}
                style={[
                  styles.modalPrimaryBtn,
                  WEB_OUTLINE_NONE,
                  { backgroundColor: theme.danger },
                ]}
              >
                <Text style={styles.modalPrimaryText}>
                  {dict.confirmClearBtn}
                </Text>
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
    paddingTop: 6,
    paddingBottom: 120,
    gap: 10,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  backCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 38,
    height: 38,
  },
  headerTitle: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    letterSpacing: -0.2,
  },
  groupHeader: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    marginTop: 8,
    marginBottom: 2,
    paddingHorizontal: 4,
    letterSpacing: 0.2,
  },
  groupCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  rowInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  rowContainer: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
  },
  rowMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextWrap: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14.5,
  },
  rowSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16.5,
  },
  rowDivider: {
    height: 1,
    marginLeft: 58,
    marginRight: 14,
    opacity: 0.6,
  },
  chipGroupWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    paddingLeft: 44,
  },
  choiceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    borderRadius: RADII.pill,
    borderWidth: 1.25,
  },
  choiceChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  inlineActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniOutlineBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    borderWidth: 1.25,
  },
  miniGhostBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  miniOutlineText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  pressedFade: {
    opacity: 0.76,
  },
  taglineText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
    opacity: 0.75,
  },
  backdropCenter: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 21, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: FONTS.bold,
    fontSize: 17,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTabRow: {
    flexDirection: 'row',
    borderRadius: RADII.pill,
    padding: 4,
    gap: 4,
  },
  modalTabBtn: {
    flex: 1,
    borderRadius: RADII.pill,
    paddingVertical: 8,
    alignItems: 'center',
  },
  modalTabText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  modalBody: {
    gap: 10,
  },
  modalHint: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  jsonBox: {
    minHeight: 130,
    maxHeight: 190,
    borderRadius: RADII.input,
    padding: 12,
    fontFamily: FONTS.medium,
    fontSize: 12,
    textAlignVertical: 'top',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  modalPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: RADII.pill,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  modalPrimaryText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
  modalSecondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: RADII.pill,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  modalSecondaryText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
  },
});

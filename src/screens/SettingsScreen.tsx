import React, { useEffect, useMemo, useState } from 'react';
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
  Palette,
  RotateCcw,
  Send,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  Vibrate,
  X,
} from 'lucide-react-native';
import {
  getPwaInstallSnapshot,
  subscribePwaInstall,
  triggerPwaInstallPrompt,
} from '../lib/pwa';
import { KoraSwitch } from '../components/KoraSwitch';
import { SegmentedControl } from '../components/SegmentedControl';
import { getDict } from '../i18n/translations';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  COLOR_THEME_PRESETS,
  FONTS,
  RADII,
  WEB_EASE_TRANSITION,
  getDarkRimStyle,
  getGlassCardStyle,
  getOutlinedBrandStyle,
} from '../theme/tokens';
import { ColorThemeId, Language, ThemeMode } from '../types/habit';

interface SettingsScreenProps {
  onBack?: () => void;
}

const WEB_OUTLINE_NONE =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined;

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
  const {
    state,
    theme,
    nextReminder,
    setThemeMode,
    setColorTheme,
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

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);
  const themeMode: ThemeMode = state.settings.themeMode ?? 'system';
  const colorThemeId: ColorThemeId = state.settings.colorTheme ?? 'apricot';

  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [backupTab, setBackupTab] = useState<'export' | 'import'>('export');
  const [importPayload, setImportPayload] = useState('');
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [pwaState, setPwaState] = useState(() => getPwaInstallSnapshot());

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    setPwaState(getPwaInstallSnapshot());
    return subscribePwaInstall(() => setPwaState(getPwaInstallSnapshot()));
  }, []);

  const handleInstallPwa = async () => {
    if (pwaState.isStandalone) return;
    if (pwaState.canPromptInstall) {
      await triggerPwaInstallPrompt();
      return;
    }
    showToast(
      pwaState.isIosSafari
        ? dict.pwaIosHintToast
        : dict.pwaBrowserMenuHintToast
    );
  };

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

  const reminderSubtitle =
    state.settings.notificationsEnabled && nextReminder
      ? `${dict.nextReminderPrefix}: ${nextReminder.habit.name} · ${nextReminder.time}`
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
      {/* Standard Kora Screen Header */}
      <View style={styles.header}>
        {onBack && (
          <Pressable
            onPress={onBack}
            accessibilityLabel={dict.backToAccount}
            style={({ pressed }) => [
              styles.backBtn,
              WEB_EASE_TRANSITION,
              WEB_OUTLINE_NONE,
              { opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <ChevronLeft size={16} color={theme.brand} strokeWidth={2.4} />
            <Text style={[styles.backText, { color: theme.brand }]}>
              {dict.backToAccount}
            </Text>
          </Pressable>
        )}
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          {dict.settingsTitle}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {dict.settingsSub}
        </Text>
      </View>

      {/* Group 1: General & Appearance */}
      <Text style={[styles.groupHeader, { color: theme.textSecondary }]}>
        {dict.settingsGroupGeneral}
      </Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.card, borderColor: theme.lineMuted },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          getDarkRimStyle(theme),
          glassCard,
        ]}
      >
        {/* Appearance / Theme Mode (System / Light / Dark) */}
        <View style={styles.themeBlock}>
          <View style={styles.rowMain}>
            <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
              <Sun size={16} color={theme.brand} strokeWidth={2.1} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                {dict.themeLabel}
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {dict.themeSub}
              </Text>
            </View>
          </View>
          <View style={styles.themeSegmentWrap}>
            <SegmentedControl<ThemeMode>
              compact
              theme={theme}
              value={themeMode}
              onChange={setThemeMode}
              options={[
                { value: 'system', label: dict.themeSystem },
                { value: 'light', label: dict.themeLight },
                { value: 'dark', label: dict.themeDark },
              ]}
            />
          </View>
        </View>

        <View
          style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
        />

        {/* Color Theme Presets (3 Curated Palettes) */}
        <View style={styles.themeBlock}>
          <View style={styles.rowMain}>
            <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
              <Palette size={16} color={theme.brand} strokeWidth={2.1} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                {dict.colorThemeLabel}
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {dict.colorThemeSub}
              </Text>
            </View>
          </View>
          <View style={[styles.themeSegmentWrap, styles.colorPresetRow]}>
            {COLOR_THEME_PRESETS.map((preset) => {
              const active = colorThemeId === preset.id;
              const label =
                preset.id === 'apricot'
                  ? dict.colorThemeApricot
                  : preset.id === 'emerald'
                  ? dict.colorThemeEmerald
                  : dict.colorThemeLavender;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => setColorTheme(preset.id)}
                  style={({ pressed }) => [
                    styles.colorPresetChip,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    {
                      backgroundColor: active
                        ? theme.brandLight
                        : theme.surfaceSubtle,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <View style={[styles.colorSwatchWrap, { backgroundColor: preset.accent }]}>
                    <View
                      style={[styles.colorSwatchDot, { backgroundColor: preset.primary }]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.colorPresetLabel,
                      {
                        color: active ? theme.brand : theme.textSecondary,
                        fontFamily: active ? FONTS.bold : FONTS.medium,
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

        {/* Language (Single-row VI | EN SegmentedControl) */}
        <View style={styles.rowInline}>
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
          <View style={styles.langWrap}>
            <SegmentedControl<Language>
              compact
              theme={theme}
              value={lang}
              onChange={setLanguage}
              options={[
                { value: 'vi', label: 'VI' },
                { value: 'en', label: 'EN' },
              ]}
            />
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
          getDarkRimStyle(theme),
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
                BADGE_XS,
                WEB_EASE_TRANSITION,
                WEB_OUTLINE_NONE,
                getOutlinedBrandStyle(theme),
                pressed && styles.pressedFade,
              ]}
            >
              <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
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

        {/* Background Web Push */}
        {webPushStatus !== 'unsupported' && (
          <>
            <View
              style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
            />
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
                        BADGE_XS,
                        WEB_EASE_TRANSITION,
                        WEB_OUTLINE_NONE,
                        getOutlinedBrandStyle(theme),
                        pressed && styles.pressedFade,
                      ]}
                    >
                      <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                        {dict.webPushTestBtn}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        void disableBackgroundPush();
                      }}
                      style={({ pressed }) => [
                        BADGE_XS,
                        WEB_EASE_TRANSITION,
                        WEB_OUTLINE_NONE,
                        { backgroundColor: theme.surfaceSubtle },
                        pressed && styles.pressedFade,
                      ]}
                    >
                      <Text
                        style={[
                          BADGE_XS_TEXT,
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
                    style={({ pressed }) => [
                      BADGE_XS,
                      WEB_EASE_TRANSITION,
                      WEB_OUTLINE_NONE,
                      getOutlinedBrandStyle(theme),
                      pressed && styles.pressedFade,
                    ]}
                  >
                    <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                      {dict.webPushEnableBtn}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          </>
        )}

        <View
          style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
        />

        {/* Primary Reminder Time (Single-row time TextInput like original) */}
        <View style={styles.rowInline}>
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
          <TextInput
            value={state.settings.reminderTime}
            onChangeText={setReminderTime}
            maxLength={5}
            placeholder="08:00"
            placeholderTextColor={theme.textSecondary}
            style={[
              styles.timeInput,
              {
                backgroundColor: theme.surfaceSubtle,
                color: theme.textPrimary,
              },
            ]}
          />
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
          <View style={[BADGE_XS, getOutlinedBrandStyle(theme)]}>
            <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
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
          getDarkRimStyle(theme),
          glassCard,
        ]}
      >
        {/* Install as App (PWA) on Web */}
        {Platform.OS === 'web' && (
          <>
            <Pressable
              disabled={pwaState.isStandalone}
              onPress={() => {
                void handleInstallPwa();
              }}
              style={({ pressed }) => [
                styles.rowInline,
                WEB_EASE_TRANSITION,
                WEB_OUTLINE_NONE,
                pressed && !pwaState.isStandalone && { backgroundColor: theme.surfaceSubtle },
              ]}
            >
              <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
                <Smartphone size={16} color={theme.brand} strokeWidth={2.1} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                  {dict.pwaInstallTitle}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                  {pwaState.isStandalone
                    ? dict.pwaInstallInstalledSub
                    : pwaState.isIosSafari
                    ? dict.pwaInstallIosSub
                    : dict.pwaInstallSub}
                </Text>
              </View>
              {pwaState.isStandalone ? (
                <View style={[BADGE_XS, { backgroundColor: theme.mintSoft }]}>
                  <Text style={[BADGE_XS_TEXT, { color: theme.mint }]}>
                    {dict.pwaInstalledBadge}
                  </Text>
                </View>
              ) : (
                <View style={[BADGE_XS, getOutlinedBrandStyle(theme)]}>
                  <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                    {dict.pwaInstallBtn}
                  </Text>
                </View>
              )}
            </Pressable>

            <View
              style={[styles.rowDivider, { backgroundColor: theme.lineMuted }]}
            />
          </>
        )}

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
    paddingBottom: 120,
    gap: 10,
  },
  header: {
    gap: 3,
    paddingTop: 2,
    marginBottom: 4,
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
  title: {
    fontFamily: FONTS.bold,
    fontSize: 22,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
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
  themeBlock: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
  },
  themeSegmentWrap: {
    paddingLeft: 44,
  },
  colorPresetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  colorPresetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
  },
  colorSwatchWrap: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSwatchDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  colorPresetLabel: {
    fontSize: 12.5,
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
    flexShrink: 0,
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
  langWrap: {
    width: 108,
    flexShrink: 0,
  },
  timeInput: {
    width: 78,
    height: 36,
    borderRadius: 10,
    textAlign: 'center',
    fontFamily: FONTS.bold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  inlineActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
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
    borderRadius: RADII.sheet,
    padding: 16,
    gap: 12,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: RADII.card,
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

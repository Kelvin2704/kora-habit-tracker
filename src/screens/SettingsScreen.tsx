import React, { useState } from 'react';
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
  Calendar,
  ChevronLeft,
  Copy,
  Download,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import {
  BADGE_XS,
  BADGE_XS_TEXT,
  FONTS,
  getGlassCardStyle,
  getOutlinedBrandStyle,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { SegmentedControl } from '../components/SegmentedControl';
import { KoraLogo } from '../components/KoraLogo';
import { KoraSwitch } from '../components/KoraSwitch';
import { Language, ThemeMode } from '../types/habit';

interface SettingsScreenProps {
  onBack?: () => void;
}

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

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);
  const themeMode: ThemeMode = state.settings.themeMode ?? 'system';

  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [backupTab, setBackupTab] = useState<'export' | 'import'>('export');
  const [exportPayload, setExportPayload] = useState('');
  const [importPayload, setImportPayload] = useState('');
  const [clearModalOpen, setClearModalOpen] = useState(false);

  const openBackupModal = (initialTab: 'export' | 'import') => {
    setBackupTab(initialTab);
    setExportPayload(exportBackupJson());
    setImportPayload('');
    setBackupModalOpen(true);
  };

  const handleDownloadJson = () => {
    const json = exportBackupJson();
    setExportPayload(json);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kora-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(dict.toastBackupExported);
    }
  };

  const handleCopyJson = async () => {
    const json = exportPayload || exportBackupJson();
    if (
      Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      navigator.clipboard
    ) {
      try {
        await navigator.clipboard.writeText(json);
        showToast(dict.toastBackupCopied);
      } catch {
        // Fallback: user can manually select the text box
      }
    }
  };

  const handleImportSubmit = () => {
    if (!importPayload.trim()) return;
    const ok = importBackupJson(importPayload);
    if (ok) {
      setBackupModalOpen(false);
      setImportPayload('');
    }
  };

  const renderDataRow = ({
    icon,
    label,
    sub,
    actionLabel,
    actionColor,
    onPress,
    titleColor,
  }: {
    icon: React.ReactNode;
    label: string;
    sub: string;
    actionLabel: string;
    actionColor: string;
    onPress: () => void;
    titleColor?: string;
  }) => (
    <Pressable
      onPress={onPress}
      style={(statePress) => {
        const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
        return [
          styles.row,
          styles.borderlessRow,
          WEB_EASE_TRANSITION,
          {
            backgroundColor:
              statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
          },
        ];
      }}
    >
      <View style={styles.dataBtnLeft}>
        {icon}
        <View style={{ flex: 1 }}>
          <Text style={[styles.dataBtnText, { color: titleColor ?? theme.textPrimary }]}>
            {label}
          </Text>
          <Text style={[styles.dataBtnSub, { color: theme.textSecondary }]}>
            {sub}
          </Text>
        </View>
      </View>
      <Text style={[styles.dataBtnAction, { color: actionColor }]}>
        {actionLabel}
      </Text>
    </Pressable>
  );

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        {onBack && (
          <Pressable
            onPress={onBack}
            style={({ pressed }) => [
              styles.backBtn,
              WEB_EASE_TRANSITION,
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

      {/* Preferences Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        {/* Language Switcher */}
        <View style={styles.row}>
          <View style={styles.rowText}>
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

        <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />

        {/* 3-Option Theme Mode: System / Light / Dark */}
        <View style={styles.themeBlock}>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.themeLabel}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {dict.themeSub}
            </Text>
          </View>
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

        <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />

        {/* Liquid Glass UI Option */}
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.liquidGlass}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {dict.liquidGlassSub}
            </Text>
          </View>
          <KoraSwitch
            theme={theme}
            value={state.settings.liquidGlass}
            onValueChange={toggleLiquidGlass}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />

        {/* Haptic Feedback */}
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.haptics}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {dict.hapticsSub}
            </Text>
          </View>
          <KoraSwitch
            theme={theme}
            value={state.settings.hapticsEnabled}
            onValueChange={toggleHaptics}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />

        {/* Timed Reminders Toggle */}
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.notificationsLabel}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {nextReminder
                ? `${dict.nextReminderPrefix}: ${nextReminder.habit.name} · ${nextReminder.time}`
                : dict.notificationsSub}
            </Text>
          </View>
          <View style={styles.reminderControls}>
            <Pressable
              onPress={triggerTestReminder}
              style={({ pressed }) => [
                BADGE_XS,
                WEB_EASE_TRANSITION,
                getOutlinedBrandStyle(theme),
                { opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                {dict.testReminderBtn}
              </Text>
            </Pressable>
            <KoraSwitch
              theme={theme}
              value={state.settings.notificationsEnabled}
              onValueChange={toggleNotifications}
            />
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />

        {/* Daily Reminder */}
        <View style={styles.row}>
          <View style={styles.rowText}>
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

        {/* Background Web Push (when browser is closed) */}
        {webPushStatus !== 'unsupported' && (
          <>
            <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                  {dict.webPushTitle}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                  {webPushStatus === 'subscribed'
                    ? dict.webPushSubActive
                    : webPushStatus === 'denied'
                    ? dict.webPushSubDenied
                    : dict.webPushSubReady}
                </Text>
              </View>
              <View style={styles.reminderControls}>
                {webPushStatus === 'subscribed' ? (
                  <>
                    <Pressable
                      onPress={() => {
                        testBackgroundPush();
                      }}
                      style={({ pressed }) => [
                        BADGE_XS,
                        WEB_EASE_TRANSITION,
                        Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                        getOutlinedBrandStyle(theme),
                        { opacity: pressed ? 0.72 : 1 },
                      ]}
                    >
                      <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                        {dict.webPushTestBtn}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        disableBackgroundPush();
                      }}
                      style={({ pressed }) => [
                        BADGE_XS,
                        WEB_EASE_TRANSITION,
                        Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                        {
                          backgroundColor: theme.surfaceSubtle,
                          opacity: pressed ? 0.72 : 1,
                        },
                      ]}
                    >
                      <Text style={[BADGE_XS_TEXT, { color: theme.textSecondary }]}>
                        {dict.webPushDisableBtn}
                      </Text>
                    </Pressable>
                  </>
                ) : (
                  <Pressable
                    onPress={() => {
                      enableBackgroundPush();
                    }}
                    style={({ pressed }) => [
                      BADGE_XS,
                      WEB_EASE_TRANSITION,
                      Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                      getOutlinedBrandStyle(theme),
                      { opacity: pressed ? 0.72 : 1 },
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

        <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />

        {/* Export Calendar Reminders (.ics) */}
        <Pressable
          onPress={exportCalendarIcs}
          style={(statePress) => {
            const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
            return [
              styles.row,
              styles.borderlessRow,
              WEB_EASE_TRANSITION,
              {
                backgroundColor:
                  statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
              },
            ];
          }}
        >
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.exportCalendarBtn}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {dict.exportCalendarSub}
            </Text>
          </View>
          <View
            style={[
              BADGE_XS,
              getOutlinedBrandStyle(theme),
              { gap: 5 },
            ]}
          >
            <Calendar size={12} color={theme.brand} strokeWidth={2.2} />
            <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
              {dict.exportBtn}
            </Text>
          </View>
        </Pressable>
      </View>

      {/* Borderless Data Management Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        <Text style={[styles.sectionLabel, styles.dataHeaderLabel, { color: theme.textSecondary }]}>
          {dict.dataHeader.toUpperCase()}
        </Text>

        {renderDataRow({
          icon: <Download size={16} color={theme.brand} strokeWidth={2.2} />,
          label: dict.exportBackup,
          sub: dict.exportBackupSub,
          actionLabel: dict.exportBtn,
          actionColor: theme.brand,
          onPress: () => openBackupModal('export'),
        })}

        <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />

        {renderDataRow({
          icon: <Upload size={16} color={theme.brand} strokeWidth={2.2} />,
          label: dict.importBackup,
          sub: dict.importBackupSub,
          actionLabel: dict.importBtn,
          actionColor: theme.brand,
          onPress: () => openBackupModal('import'),
        })}

        <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />

        {renderDataRow({
          icon: <RotateCcw size={16} color={theme.textSecondary} strokeWidth={2} />,
          label: dict.replayOnboarding,
          sub: dict.replayOnboardingSub,
          actionLabel: dict.openBtn,
          actionColor: theme.textSecondary,
          onPress: replayOnboarding,
        })}

        <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />

        {renderDataRow({
          icon: <Trash2 size={16} color={theme.danger} strokeWidth={2} />,
          label: dict.clearAllData,
          sub: dict.clearAllDataSub,
          actionLabel: dict.clearBtn,
          actionColor: theme.danger,
          titleColor: theme.danger,
          onPress: () => setClearModalOpen(true),
        })}
      </View>

      {/* About Card */}
      <View
        style={[
          styles.card,
          styles.aboutCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        <KoraLogo size={36} />
        <View>
          <Text style={[styles.aboutName, { color: theme.textPrimary }]}>kora</Text>
          <Text style={[styles.aboutSub, { color: theme.textSecondary }]}>
            {dict.tagline} · v2.0
          </Text>
        </View>
      </View>

      {/* Backup / Restore Modal */}
      <Modal
        visible={backupModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setBackupModalOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setBackupModalOpen(false)}
        >
          <Pressable
            style={[styles.modalSheet, { backgroundColor: theme.card }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHead}>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                {dict.backupModalTitle}
              </Text>
              <Pressable
                onPress={() => setBackupModalOpen(false)}
                style={[styles.closeBtn, { backgroundColor: theme.surfaceSubtle }]}
              >
                <X size={18} color={theme.textSecondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            <SegmentedControl<'export' | 'import'>
              theme={theme}
              value={backupTab}
              onChange={setBackupTab}
              options={[
                { value: 'export', label: dict.backupExportTab },
                { value: 'import', label: dict.backupImportTab },
              ]}
            />

            {backupTab === 'export' ? (
              <View style={styles.modalBody}>
                <Text style={[styles.modalHint, { color: theme.textSecondary }]}>
                  {dict.backupCopyHint}
                </Text>
                <TextInput
                  multiline
                  editable={false}
                  value={exportPayload}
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
                      {
                        backgroundColor: theme.surfaceSubtle,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <Copy size={15} color={theme.brand} strokeWidth={2.2} />
                    <Text
                      style={[styles.modalSecondaryText, { color: theme.brand }]}
                    >
                      {dict.backupCopyBtn}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.modalBody}>
                <Text style={[styles.modalHint, { color: theme.textSecondary }]}>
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
            style={[styles.confirmCard, { backgroundColor: theme.card }]}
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
    gap: 16,
  },
  header: {
    paddingTop: 4,
    gap: 2,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  backText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
  },
  card: {
    borderRadius: RADII.card,
    padding: 8,
  },
  cardShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    gap: 12,
  },
  borderlessRow: {
    borderRadius: 14,
  },
  themeBlock: {
    padding: 12,
    gap: 10,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
  },
  rowSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 2,
  },
  langWrap: {
    width: 96,
  },
  divider: {
    height: 1,
    marginHorizontal: 12,
  },
  reminderControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeInput: {
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    paddingVertical: 7,
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    minWidth: 68,
  },
  sectionLabel: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  dataHeaderLabel: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 4,
  },
  dataBtnLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  dataBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  dataBtnSub: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    marginTop: 1,
  },
  dataBtnAction: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  aboutCard: {
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  aboutName: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    textTransform: 'lowercase',
  },
  aboutSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 2,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdropCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 440,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    paddingBottom: 24,
    gap: 14,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    padding: 22,
    gap: 14,
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: FONTS.bold,
    fontSize: 18,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    gap: 12,
  },
  modalHint: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  jsonBox: {
    borderRadius: RADII.input,
    padding: 12,
    height: 150,
    fontFamily: FONTS.regular,
    fontSize: 12,
    textAlignVertical: 'top',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modalPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 12,
  },
  modalPrimaryText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  modalSecondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 12,
  },
  modalSecondaryText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
});

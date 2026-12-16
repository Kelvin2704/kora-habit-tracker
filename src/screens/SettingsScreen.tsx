import React, { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Copy,
  Download,
  RotateCcw,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import { FONTS, getGlassCardStyle, RADII } from '../theme/tokens';
import { getDict, getFocusGoalLabel } from '../i18n/translations';
import { SegmentedControl } from '../components/SegmentedControl';
import { KoraLogo } from '../components/KoraLogo';
import { FocusGoal, Language } from '../types/habit';

const FOCUS_GOALS: FocusGoal[] = ['health', 'focus', 'mindfulness', 'balance'];

export const SettingsScreen: React.FC = () => {
  const {
    state,
    theme,
    nextReminder,
    updateProfile,
    toggleTheme,
    toggleLiquidGlass,
    toggleNotifications,
    triggerTestReminder,
    toggleHaptics,
    setLanguage,
    setReminderTime,
    exportBackupJson,
    importBackupJson,
    replayOnboarding,
    clearAllData,
    showToast,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);

  const [nameDraft, setNameDraft] = useState(state.profile.name);
  const [goalDraft, setGoalDraft] = useState<FocusGoal>(state.profile.focusGoal);

  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [backupTab, setBackupTab] = useState<'export' | 'import'>('export');
  const [exportPayload, setExportPayload] = useState('');
  const [importPayload, setImportPayload] = useState('');
  const [clearModalOpen, setClearModalOpen] = useState(false);

  useEffect(() => {
    setNameDraft(state.profile.name);
    setGoalDraft(state.profile.focusGoal);
  }, [state.profile.name, state.profile.focusGoal]);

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

  const profileDirty =
    nameDraft.trim() !== state.profile.name ||
    goalDraft !== state.profile.focusGoal;

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          {dict.settingsTitle}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {dict.settingsSub}
        </Text>
      </View>

      {/* Profile Card */}
      <View
        style={[
          styles.card,
          styles.sectionPad,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        <View style={styles.profileHeadRow}>
          <View style={styles.profileHeadLeft}>
            <View
              style={[styles.avatarBox, { backgroundColor: theme.brandLight }]}
            >
              <User size={18} color={theme.brand} strokeWidth={2.2} />
            </View>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              {dict.profileHeader.toUpperCase()}
            </Text>
          </View>
          {profileDirty && (
            <Pressable
              onPress={() =>
                updateProfile({ name: nameDraft, focusGoal: goalDraft })
              }
              style={({ pressed }) => [
                styles.savePill,
                { backgroundColor: theme.brand, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Text style={styles.savePillText}>{dict.saveProfile}</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            {dict.profileName}
          </Text>
          <TextInput
            value={nameDraft}
            onChangeText={setNameDraft}
            placeholder={dict.profileNamePlaceholder}
            placeholderTextColor={theme.textSecondary}
            style={[
              styles.textInput,
              {
                backgroundColor: theme.surfaceSubtle,
                color: theme.textPrimary,
              },
            ]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            {dict.profileGoal}
          </Text>
          <View style={styles.goalChips}>
            {FOCUS_GOALS.map((g) => {
              const active = goalDraft === g;
              return (
                <Pressable
                  key={g}
                  onPress={() => setGoalDraft(g)}
                  style={({ pressed }) => [
                    styles.goalChip,
                    {
                      backgroundColor: active
                        ? theme.brandLight
                        : theme.surfaceSubtle,
                      borderColor: active ? theme.brand : 'transparent',
                      borderWidth: 1,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.goalChipText,
                      { color: active ? theme.brand : theme.textSecondary },
                    ]}
                  >
                    {getFocusGoalLabel(lang, g)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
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

        {/* Dark Mode */}
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              {dict.darkMode}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {dict.darkModeSub}
            </Text>
          </View>
          <Switch
            value={state.settings.darkMode}
            onValueChange={toggleTheme}
            trackColor={{ false: theme.surfaceHover, true: theme.brand }}
            thumbColor="#FFFFFF"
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
          <Switch
            value={state.settings.liquidGlass}
            onValueChange={toggleLiquidGlass}
            trackColor={{ false: theme.surfaceHover, true: theme.brand }}
            thumbColor="#FFFFFF"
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
          <Switch
            value={state.settings.hapticsEnabled}
            onValueChange={toggleHaptics}
            trackColor={{ false: theme.surfaceHover, true: theme.brand }}
            thumbColor="#FFFFFF"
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
                styles.testReminderBtn,
                {
                  backgroundColor: theme.brandLight,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text style={[styles.testReminderText, { color: theme.brand }]}>
                {dict.testReminderBtn}
              </Text>
            </Pressable>
            <Switch
              value={state.settings.notificationsEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ false: theme.surfaceHover, true: theme.brand }}
              thumbColor="#FFFFFF"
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
      </View>

      {/* Real Data Management Card */}
      <View
        style={[
          styles.card,
          styles.sectionPad,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          {dict.dataHeader.toUpperCase()}
        </Text>

        <Pressable
          onPress={() => openBackupModal('export')}
          style={({ pressed }) => [
            styles.dataBtn,
            {
              backgroundColor: theme.surfaceSubtle,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <View style={styles.dataBtnLeft}>
            <Download size={16} color={theme.brand} strokeWidth={2.2} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.dataBtnText, { color: theme.textPrimary }]}>
                {dict.exportBackup}
              </Text>
              <Text style={[styles.dataBtnSub, { color: theme.textSecondary }]}>
                {dict.exportBackupSub}
              </Text>
            </View>
          </View>
          <Text style={[styles.dataBtnAction, { color: theme.brand }]}>
            {dict.exportBtn}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => openBackupModal('import')}
          style={({ pressed }) => [
            styles.dataBtn,
            {
              backgroundColor: theme.surfaceSubtle,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <View style={styles.dataBtnLeft}>
            <Upload size={16} color={theme.brand} strokeWidth={2.2} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.dataBtnText, { color: theme.textPrimary }]}>
                {dict.importBackup}
              </Text>
              <Text style={[styles.dataBtnSub, { color: theme.textSecondary }]}>
                {dict.importBackupSub}
              </Text>
            </View>
          </View>
          <Text style={[styles.dataBtnAction, { color: theme.brand }]}>
            {dict.importBtn}
          </Text>
        </Pressable>

        <Pressable
          onPress={replayOnboarding}
          style={({ pressed }) => [
            styles.dataBtn,
            {
              backgroundColor: theme.surfaceSubtle,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <View style={styles.dataBtnLeft}>
            <RotateCcw size={16} color={theme.textSecondary} strokeWidth={2} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.dataBtnText, { color: theme.textPrimary }]}>
                {dict.replayOnboarding}
              </Text>
              <Text style={[styles.dataBtnSub, { color: theme.textSecondary }]}>
                {dict.replayOnboardingSub}
              </Text>
            </View>
          </View>
          <Text style={[styles.dataBtnAction, { color: theme.textSecondary }]}>
            {dict.openBtn}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setClearModalOpen(true)}
          style={({ pressed }) => [
            styles.dataBtn,
            {
              backgroundColor: theme.surfaceSubtle,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <View style={styles.dataBtnLeft}>
            <Trash2 size={16} color={theme.danger} strokeWidth={2} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.dataBtnText, { color: theme.danger }]}>
                {dict.clearAllData}
              </Text>
              <Text style={[styles.dataBtnSub, { color: theme.textSecondary }]}>
                {dict.clearAllDataSub}
              </Text>
            </View>
          </View>
          <Text style={[styles.dataBtnAction, { color: theme.danger }]}>
            {dict.clearBtn}
          </Text>
        </Pressable>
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
            {dict.tagline} · v2.0 Offline-First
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
    paddingHorizontal: 20,
    paddingBottom: 120,
    gap: 18,
  },
  header: {
    paddingTop: 4,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    marginTop: 2,
  },
  card: {
    borderRadius: RADII.card,
    padding: 8,
  },
  sectionPad: {
    padding: 16,
    gap: 12,
  },
  cardShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  profileHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileHeadLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  savePillText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  textInput: {
    borderRadius: RADII.input,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
  goalChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  goalChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  goalChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    gap: 12,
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
  testReminderBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  testReminderText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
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
  dataBtn: {
    borderRadius: RADII.input,
    paddingHorizontal: 13,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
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
    fontSize: 11,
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
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
    paddingBottom: 28,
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

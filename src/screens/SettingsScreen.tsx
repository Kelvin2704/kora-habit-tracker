import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useKora } from '../store/useKoraStore';
import { FONTS, RADII } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { SegmentedControl } from '../components/SegmentedControl';
import { KoraLogo } from '../components/KoraLogo';
import { Language } from '../types/habit';

export const SettingsScreen: React.FC = () => {
  const {
    state,
    theme,
    toggleTheme,
    toggleHaptics,
    setLanguage,
    setReminderTime,
    resetSampleData,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);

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

      {/* Preferences Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card },
          !theme.isDark && styles.cardShadow,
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
            placeholder="08:30"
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

      {/* Data Card */}
      <View
        style={[
          styles.card,
          styles.dataCard,
          { backgroundColor: theme.card },
          !theme.isDark && styles.cardShadow,
        ]}
      >
        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          {dict.dataHeader.toUpperCase()}
        </Text>
        <Pressable
          onPress={resetSampleData}
          style={({ pressed }) => [
            styles.dataBtn,
            {
              backgroundColor: theme.surfaceSubtle,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Text style={[styles.dataBtnText, { color: theme.textPrimary }]}>
            {dict.restoreSample}
          </Text>
          <Text style={[styles.dataBtnAction, { color: theme.brand }]}>
            {dict.resetBtn}
          </Text>
        </Pressable>
      </View>

      {/* About Card */}
      <View
        style={[
          styles.card,
          styles.aboutCard,
          { backgroundColor: theme.card },
          !theme.isDark && styles.cardShadow,
        ]}
      >
        <KoraLogo size={36} />
        <View>
          <Text style={[styles.aboutName, { color: theme.textPrimary }]}>kora</Text>
          <Text style={[styles.aboutSub, { color: theme.textSecondary }]}>
            {dict.tagline} · v1.0 Expo
          </Text>
        </View>
      </View>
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
  dataCard: {
    padding: 16,
    gap: 12,
  },
  sectionLabel: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    letterSpacing: 0.6,
  },
  dataBtn: {
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dataBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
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
});

import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ChevronRight,
  Cloud,
  Flame,
  ListChecks,
  LogOut,
  RefreshCw,
  Settings,
  User,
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
import { getDict, getFocusGoalLabel } from '../i18n/translations';
import { FocusGoal } from '../types/habit';

interface AccountScreenProps {
  onOpenSettings: () => void;
}

const FOCUS_GOALS: FocusGoal[] = ['health', 'focus', 'mindfulness', 'balance'];

export const AccountScreen: React.FC<AccountScreenProps> = ({
  onOpenSettings,
}) => {
  const {
    state,
    theme,
    activeHabits,
    isGuestMode,
    guestHabitLimit,
    isSyncingCloud,
    getOverallStreak,
    requestAccountPrompt,
    syncNowWithCloud,
    signOutAccount,
    updateProfile,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);

  const [nameDraft, setNameDraft] = useState(state.profile.name);
  const [goalDraft, setGoalDraft] = useState<FocusGoal>(state.profile.focusGoal);

  useEffect(() => {
    setNameDraft(state.profile.name);
    setGoalDraft(state.profile.focusGoal);
  }, [state.profile.name, state.profile.focusGoal]);

  const profileDirty =
    nameDraft.trim() !== state.profile.name ||
    goalDraft !== state.profile.focusGoal;

  const trimmedName = state.profile.name.trim();
  const initial = trimmedName ? trimmedName[0].toUpperCase() : '';
  const streak = getOverallStreak();

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          {dict.accountTitle}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {dict.accountSub}
        </Text>
      </View>

      {/* Account Hero Card with Avatar */}
      <View
        style={[
          styles.card,
          styles.sectionPad,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        <View style={styles.heroRow}>
          <View style={[styles.avatarCircle, { backgroundColor: theme.brandLight }]}>
            {initial ? (
              <Text style={[styles.avatarInitial, { color: theme.brand }]}>
                {initial}
              </Text>
            ) : (
              <User size={24} color={theme.brand} strokeWidth={2.2} />
            )}
          </View>

          <View style={{ flex: 1, gap: 5 }}>
            <Text
              numberOfLines={1}
              style={[styles.heroName, { color: theme.textPrimary }]}
            >
              {trimmedName || dict.accountGuestLabel}
            </Text>
            <View style={styles.heroMetaRow}>
              <View
                style={[
                  BADGE_XS,
                  {
                    backgroundColor: isGuestMode
                      ? theme.surfaceSubtle
                      : theme.brandLight,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    BADGE_XS_TEXT,
                    { color: isGuestMode ? theme.textSecondary : theme.brand },
                  ]}
                >
                  {isGuestMode
                    ? dict.guestBadge(activeHabits.length, guestHabitLimit)
                    : dict.cloudSyncedBadge(state.guestAccount?.userEmail || 'Cloud')}
                </Text>
              </View>
            </View>
          </View>

          {profileDirty && (
            <Pressable
              onPress={() =>
                updateProfile({ name: nameDraft, focusGoal: goalDraft })
              }
              style={({ pressed }) => [
                BADGE_XS,
                WEB_EASE_TRANSITION,
                { backgroundColor: theme.brand, opacity: pressed ? 0.82 : 1 },
              ]}
            >
              <Text style={[BADGE_XS_TEXT, { color: '#FFFFFF' }]}>
                {dict.saveProfile}
              </Text>
            </Pressable>
          )}
        </View>

        {/* Quick Stats Strip */}
        <View style={[styles.statsRow, { borderTopColor: theme.surfaceSubtle }]}>
          <View style={styles.statCell}>
            <ListChecks size={15} color={theme.brand} strokeWidth={2.2} />
            <Text style={[styles.statVal, { color: theme.textPrimary }]}>
              {activeHabits.length}
            </Text>
            <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
              {dict.accountStatsHabits}
            </Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: theme.surfaceSubtle }]} />
          <View style={styles.statCell}>
            <Flame size={15} color={theme.amber} strokeWidth={2.2} />
            <Text style={[styles.statVal, { color: theme.textPrimary }]}>
              {streak}
            </Text>
            <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
              {dict.accountStatsStreak}
            </Text>
          </View>
        </View>

        {isGuestMode ? (
          <View style={[styles.syncRow, { borderTopColor: theme.surfaceSubtle }]}>
            <Text
              style={[
                styles.syncHint,
                { color: theme.textSecondary, flex: 1 },
              ]}
            >
              {dict.promptMilestoneHabitsBody}
            </Text>
            <Pressable
              onPress={() => requestAccountPrompt('milestone_3_habits', true)}
              style={({ pressed }) => [
                BADGE_XS,
                WEB_EASE_TRANSITION,
                getOutlinedBrandStyle(theme),
                {
                  gap: 5,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Cloud size={12} color={theme.brand} strokeWidth={2.2} />
              <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                {dict.guestSyncCta}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.syncRow, { borderTopColor: theme.surfaceSubtle }]}>
            <Pressable
              disabled={isSyncingCloud}
              onPress={() => {
                syncNowWithCloud();
              }}
              style={({ pressed }) => [
                BADGE_XS,
                WEB_EASE_TRANSITION,
                getOutlinedBrandStyle(theme),
                {
                  gap: 5,
                  opacity: isSyncingCloud ? 0.6 : pressed ? 0.78 : 1,
                },
              ]}
            >
              <RefreshCw size={12} color={theme.brand} strokeWidth={2.2} />
              <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                {isSyncingCloud ? dict.cloudSyncingBtn : dict.cloudSyncNowBtn}
              </Text>
            </Pressable>
            <View style={{ flex: 1 }} />
            <Pressable
              onPress={() => {
                signOutAccount();
              }}
              style={({ pressed }) => [
                BADGE_XS,
                WEB_EASE_TRANSITION,
                {
                  backgroundColor: theme.surfaceSubtle,
                  gap: 5,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <LogOut size={12} color={theme.textSecondary} strokeWidth={2.2} />
              <Text style={[BADGE_XS_TEXT, { color: theme.textSecondary }]}>
                {dict.cloudSignOutBtn}
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Editable Profile Info Card */}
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
          {dict.profileHeader.toUpperCase()}
        </Text>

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
                    WEB_EASE_TRANSITION,
                    {
                      backgroundColor: active
                        ? theme.isDark
                          ? theme.card
                          : '#FFFFFF'
                        : theme.surfaceSubtle,
                      borderColor: active ? theme.brand : 'transparent',
                      borderWidth: 1.5,
                      opacity: pressed ? 0.78 : 1,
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

      {/* Link to Dedicated App Settings Screen */}
      <Pressable
        onPress={onOpenSettings}
        style={({ pressed }) => [
          styles.card,
          styles.settingsLinkCard,
          WEB_EASE_TRANSITION,
          {
            backgroundColor: theme.card,
            opacity: pressed ? 0.88 : 1,
            transform: [{ scale: pressed ? 0.99 : 1 }],
          },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        <View style={[styles.settingsIconBox, { backgroundColor: theme.surfaceSubtle }]}>
          <Settings size={18} color={theme.brand} strokeWidth={2.1} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.settingsTitle, { color: theme.textPrimary }]}>
            {dict.accountSettingsBtn}
          </Text>
          <Text style={[styles.settingsSub, { color: theme.textSecondary }]}>
            {dict.accountSettingsSub}
          </Text>
        </View>
        <ChevronRight size={18} color={theme.textSecondary} strokeWidth={2.2} />
      </Pressable>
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
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: FONTS.bold,
    fontSize: 20,
  },
  heroName: {
    fontFamily: FONTS.bold,
    fontSize: 17,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    marginTop: 2,
  },
  statCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  statVal: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  statDivider: {
    width: 1,
    height: 18,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  syncHint: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  sectionLabel: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    letterSpacing: 0.6,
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
    paddingVertical: 10,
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
  settingsLinkCard: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingsIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
  },
  settingsSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 1,
  },
});

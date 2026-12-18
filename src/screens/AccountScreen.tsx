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
  Camera,
  ChevronRight,
  LogIn,
  LogOut,
  Pencil,
  RefreshCw,
  Settings,
  Sparkles,
  Upload,
  X,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
import {
  KoraAvatar,
  ProfileCoverBanner,
  resizeImageFileToAvatarDataUrl,
  SAMPLE_AVATAR_PRESETS,
} from '../components/KoraArtwork';

interface AccountScreenProps {
  onOpenSettings: () => void;
  onOpenAuth: () => void;
}

const FOCUS_GOALS: FocusGoal[] = ['health', 'focus', 'mindfulness', 'balance'];
const RHYTHM_BAR_COUNT = 16;

export const AccountScreen: React.FC<AccountScreenProps> = ({
  onOpenSettings,
  onOpenAuth,
}) => {
  const {
    state,
    theme,
    activeHabits,
    isGuestMode,
    guestHabitLimit,
    isSyncingCloud,
    getOverallStreak,
    getHabit30DayRate,
    syncNowWithCloud,
    signOutAccount,
    updateProfile,
    showToast,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);

  const [editOpen, setEditOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState(state.profile.name);
  const [bioDraft, setBioDraft] = useState(state.profile.bio ?? '');
  const [goalDraft, setGoalDraft] = useState<FocusGoal>(state.profile.focusGoal);
  const [avatarDraft, setAvatarDraft] = useState<string | undefined>(
    state.profile.avatarUrl
  );

  useEffect(() => {
    if (editOpen) {
      setNameDraft(state.profile.name);
      setBioDraft(state.profile.bio ?? '');
      setGoalDraft(state.profile.focusGoal);
      setAvatarDraft(state.profile.avatarUrl);
    }
  }, [
    editOpen,
    state.profile.name,
    state.profile.bio,
    state.profile.focusGoal,
    state.profile.avatarUrl,
  ]);

  const trimmedName = state.profile.name.trim();
  const streak = getOverallStreak();
  const avg30DayRate = useMemo(() => {
    if (activeHabits.length === 0) return 0;
    const sum = activeHabits.reduce((acc, h) => acc + getHabit30DayRate(h), 0);
    return Math.round(sum / activeHabits.length);
  }, [activeHabits, getHabit30DayRate]);

  const filledBars = Math.max(
    avg30DayRate > 0 ? 1 : 0,
    Math.round((avg30DayRate / 100) * RHYTHM_BAR_COUNT)
  );
  const googleAvatarUrl = state.guestAccount?.avatarUrl;

  const handleSaveProfile = () => {
    updateProfile({
      name: nameDraft,
      bio: bioDraft,
      focusGoal: goalDraft,
      avatarUrl: avatarDraft,
    });
    setEditOpen(false);
  };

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

      {/* Hero Profile Card with Cover Banner, Avatar, Rhythm Bars & 3-Column Stats */}
      <View
        style={[
          styles.heroCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        <View style={styles.coverArea}>
          <ProfileCoverBanner isDark={theme.isDark} />
          <Pressable
            onPress={() => setEditOpen(true)}
            style={({ pressed }) => [
              BADGE_XS,
              styles.coverEditBtn,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              getOutlinedBrandStyle(theme),
              { opacity: pressed ? 0.78 : 1 },
            ]}
          >
            <Pencil size={11.5} color={theme.brand} strokeWidth={2.2} />
            <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
              {dict.editProfileBtn}
            </Text>
          </Pressable>
        </View>

        <View style={styles.profileBody}>
          {/* Overlapping Avatar + Segmented Rhythm Meter */}
          <View style={styles.avatarRow}>
            <Pressable
              onPress={() => setEditOpen(true)}
              style={({ pressed }) => [
                styles.avatarPressable,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                { opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <KoraAvatar
                size={72}
                avatarUrl={state.profile.avatarUrl}
                name={state.profile.name}
                theme={theme}
                borderColor={theme.isDark ? '#161C24' : '#FFFFFF'}
                borderWidth={3.5}
              />
              <View
                style={[
                  styles.avatarCameraBadge,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.isDark ? '#2A3442' : '#E7E2D8',
                  },
                ]}
              >
                <Camera size={12} color={theme.brand} strokeWidth={2.3} />
              </View>
            </Pressable>

            <View style={styles.rhythmCol}>
              <Text style={[styles.rhythmLabel, { color: theme.textSecondary }]}>
                {dict.accountRhythmLabel} · {avg30DayRate}%
              </Text>
              <View style={styles.rhythmBarsRow}>
                {Array.from({ length: RHYTHM_BAR_COUNT }).map((_, idx) => {
                  const active = idx < filledBars;
                  const barColor = !active
                    ? theme.surfaceSubtle
                    : idx < 5
                    ? '#2DD4BF'
                    : idx < 11
                    ? theme.brand
                    : theme.mint;
                  return (
                    <View
                      key={idx}
                      style={[styles.rhythmTick, { backgroundColor: barColor }]}
                    />
                  );
                })}
              </View>
            </View>
          </View>

          {/* Identity Info */}
          <View style={styles.identityBlock}>
            <View style={styles.nameRow}>
              <Text
                numberOfLines={1}
                style={[styles.heroName, { color: theme.textPrimary }]}
              >
                {trimmedName || dict.accountGuestLabel}
              </Text>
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
                    : getFocusGoalLabel(lang, state.profile.focusGoal)}
                </Text>
              </View>
            </View>

            {!isGuestMode && state.guestAccount?.userEmail && (
              <Text
                numberOfLines={1}
                style={[styles.emailText, { color: theme.textSecondary }]}
              >
                {state.guestAccount.userEmail}
              </Text>
            )}

            <Text style={[styles.bioText, { color: theme.textSecondary }]}>
              {state.profile.bio?.trim() ||
                (isGuestMode
                  ? `${getFocusGoalLabel(lang, state.profile.focusGoal)} · ${dict.profileDefaultBio}`
                  : dict.profileDefaultBio)}
            </Text>
          </View>
        </View>

        {/* 3-Column Stat Footer */}
        <View style={[styles.statsFooter, { borderTopColor: theme.surfaceSubtle }]}>
          <View style={styles.statCell}>
            <Text style={[styles.statVal, { color: theme.textPrimary }]}>
              {activeHabits.length}
            </Text>
            <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
              {dict.accountStatsHabits}
            </Text>
          </View>
          <View style={[styles.statCell, styles.statCellMid, { borderColor: theme.surfaceSubtle }]}>
            <Text style={[styles.statVal, { color: theme.amber }]}>
              {streak}
            </Text>
            <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
              {dict.accountStatsStreak}
            </Text>
          </View>
          <View style={styles.statCell}>
            <Text style={[styles.statVal, { color: theme.brand }]}>
              {avg30DayRate}%
            </Text>
            <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
              {dict.accountStatsRate}
            </Text>
          </View>
        </View>
      </View>

      {/* Borderless Grouped Navigation Menu */}
      <View
        style={[
          styles.menuCard,
          { backgroundColor: theme.card },
          !theme.isDark && !theme.isGlass && styles.cardShadow,
          glassCard,
        ]}
      >
        {isGuestMode && (
          <>
            <Pressable
              onPress={onOpenAuth}
              style={(statePress) => {
                const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
                return [
                  styles.menuRow,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  {
                    backgroundColor:
                      statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
                  },
                ];
              }}
            >
              <View style={[styles.menuIconBox, { backgroundColor: theme.brandLight }]}>
                <LogIn size={17} color={theme.brand} strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.menuTitle, { color: theme.brand }]}>
                  {dict.guestSyncCta}
                </Text>
                <Text numberOfLines={1} style={[styles.menuSub, { color: theme.textSecondary }]}>
                  {dict.guestAccountPromptBody}
                </Text>
              </View>
              <ChevronRight size={17} color={theme.brand} strokeWidth={2.2} />
            </Pressable>
            <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />
          </>
        )}

        <Pressable
          onPress={() => setEditOpen(true)}
          style={(statePress) => {
            const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
            return [
              styles.menuRow,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              {
                backgroundColor:
                  statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
              },
            ];
          }}
        >
          <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceSubtle }]}>
            <Sparkles size={17} color={theme.textPrimary} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuTitle, { color: theme.textPrimary }]}>
              {dict.editProfileTitle}
            </Text>
            <Text numberOfLines={1} style={[styles.menuSub, { color: theme.textSecondary }]}>
              {dict.profileAvatarLabel} · {dict.profileName} · {dict.profileGoal}
            </Text>
          </View>
          <ChevronRight size={17} color={theme.textSecondary} strokeWidth={2.2} />
        </Pressable>

        <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />

        <Pressable
          onPress={onOpenSettings}
          style={(statePress) => {
            const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
            return [
              styles.menuRow,
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              {
                backgroundColor:
                  statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
              },
            ];
          }}
        >
          <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceSubtle }]}>
            <Settings size={17} color={theme.textPrimary} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuTitle, { color: theme.textPrimary }]}>
              {dict.accountSettingsBtn}
            </Text>
            <Text numberOfLines={1} style={[styles.menuSub, { color: theme.textSecondary }]}>
              {dict.accountSettingsSub}
            </Text>
          </View>
          <ChevronRight size={17} color={theme.textSecondary} strokeWidth={2.2} />
        </Pressable>

        {!isGuestMode && (
          <>
            <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />

            <Pressable
              disabled={isSyncingCloud}
              onPress={() => {
                syncNowWithCloud();
              }}
              style={(statePress) => {
                const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
                return [
                  styles.menuRow,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  {
                    backgroundColor:
                      statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
                    opacity: isSyncingCloud ? 0.6 : 1,
                  },
                ];
              }}
            >
              <View style={[styles.menuIconBox, { backgroundColor: theme.brandLight }]}>
                <RefreshCw size={17} color={theme.brand} strokeWidth={2.1} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.menuTitle, { color: theme.textPrimary }]}>
                  {isSyncingCloud ? dict.cloudSyncingBtn : dict.cloudSyncNowBtn}
                </Text>
                <Text numberOfLines={1} style={[styles.menuSub, { color: theme.textSecondary }]}>
                  {dict.cloudSyncedBadge(state.guestAccount?.userEmail || 'Cloud')}
                </Text>
              </View>
              <ChevronRight size={17} color={theme.textSecondary} strokeWidth={2.2} />
            </Pressable>

            <View style={[styles.divider, { backgroundColor: theme.surfaceSubtle }]} />

            <Pressable
              onPress={() => {
                signOutAccount();
              }}
              style={(statePress) => {
                const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
                return [
                  styles.menuRow,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  {
                    backgroundColor:
                      statePress.pressed || hovered ? theme.surfaceSubtle : 'transparent',
                  },
                ];
              }}
            >
              <View style={[styles.menuIconBox, { backgroundColor: theme.surfaceSubtle }]}>
                <LogOut size={17} color={theme.danger} strokeWidth={2} />
              </View>
              <Text style={[styles.menuTitle, { color: theme.danger, flex: 1 }]}>
                {dict.cloudSignOutBtn}
              </Text>
            </Pressable>
          </>
        )}
      </View>

      {/* Edit Profile Modal (Avatar Upload / Google Photo / Sample Presets + Name + Bio + Goal) */}
      <Modal
        visible={editOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setEditOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setEditOpen(false)}>
          <Pressable
            style={[styles.modalSheet, { backgroundColor: theme.card }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.handle, { backgroundColor: theme.surfaceHover }]} />

            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                {dict.editProfileTitle}
              </Text>
              <Pressable
                onPress={() => setEditOpen(false)}
                style={({ pressed }) => [
                  styles.modalCloseBtn,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.72 : 1 },
                ]}
              >
                <X size={16} color={theme.textSecondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalBody}
              keyboardShouldPersistTaps="handled"
            >
              {/* Avatar Editor */}
              <View style={styles.avatarEditSection}>
                <KoraAvatar
                  size={68}
                  avatarUrl={avatarDraft}
                  name={nameDraft || state.profile.name}
                  theme={theme}
                />
                <View style={styles.avatarActionBtns}>
                  {Platform.OS === 'web' && (
                    <View style={styles.uploadBtnWrap}>
                      <View
                        style={[
                          BADGE_XS,
                          getOutlinedBrandStyle(theme),
                          { gap: 5 },
                        ]}
                      >
                        <Upload size={12} color={theme.brand} strokeWidth={2.2} />
                        <Text style={[BADGE_XS_TEXT, { color: theme.brand }]}>
                          {dict.avatarUploadBtn}
                        </Text>
                      </View>
                      {React.createElement('input', {
                        type: 'file',
                        accept: 'image/*',
                        onChange: async (e: {
                          target: { files?: FileList | null; value: string };
                        }) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          try {
                            const dataUrl = await resizeImageFileToAvatarDataUrl(file);
                            setAvatarDraft(dataUrl);
                          } catch {
                            showToast('Could not load image');
                          }
                        },
                        style: {
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          opacity: 0,
                          cursor: 'pointer',
                        },
                      })}
                    </View>
                  )}

                  {googleAvatarUrl && (
                    <Pressable
                      onPress={() => setAvatarDraft(googleAvatarUrl)}
                      style={({ pressed }) => [
                        BADGE_XS,
                        WEB_EASE_TRANSITION,
                        Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                        avatarDraft === googleAvatarUrl
                          ? getOutlinedBrandStyle(theme)
                          : { backgroundColor: theme.surfaceSubtle },
                        { opacity: pressed ? 0.78 : 1 },
                      ]}
                    >
                      <Text
                        style={[
                          BADGE_XS_TEXT,
                          {
                            color:
                              avatarDraft === googleAvatarUrl
                                ? theme.brand
                                : theme.textSecondary,
                          },
                        ]}
                      >
                        {dict.avatarUseGoogleBtn}
                      </Text>
                    </Pressable>
                  )}
                </View>

                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  {dict.avatarPresetsLabel}
                </Text>
                <View style={styles.presetsRow}>
                  {SAMPLE_AVATAR_PRESETS.map((preset) => {
                    const active = avatarDraft === preset.id;
                    return (
                      <Pressable
                        key={preset.id}
                        onPress={() => setAvatarDraft(preset.id)}
                        style={({ pressed }) => [
                          styles.presetAvatarBtn,
                          WEB_EASE_TRANSITION,
                          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                          {
                            backgroundColor: preset.bg,
                            borderColor: active ? theme.brand : 'transparent',
                            borderWidth: 2,
                            opacity: pressed ? 0.78 : 1,
                          },
                        ]}
                      >
                        <Text style={styles.presetEmoji}>{preset.emoji}</Text>
                      </Pressable>
                    );
                  })}
                </View>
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
                  maxLength={32}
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
                  {dict.profileBioLabel}
                </Text>
                <TextInput
                  value={bioDraft}
                  onChangeText={setBioDraft}
                  placeholder={dict.profileBioPlaceholder}
                  placeholderTextColor={theme.textSecondary}
                  maxLength={80}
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
                          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                          active
                            ? getOutlinedBrandStyle(theme)
                            : {
                                backgroundColor: theme.surfaceSubtle,
                                borderColor: 'transparent',
                                borderWidth: 1.25,
                              },
                          { opacity: pressed ? 0.78 : 1 },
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

              <Pressable
                onPress={handleSaveProfile}
                style={({ pressed }) => [
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  { opacity: pressed ? 0.88 : 1, marginTop: 4 },
                ]}
              >
                <LinearGradient
                  colors={['#0F766E', '#10B981']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.saveBtn}
                >
                  <Text style={styles.saveBtnText}>{dict.saveProfile}</Text>
                </LinearGradient>
              </Pressable>
            </ScrollView>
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
  heroCard: {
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
  coverArea: {
    position: 'relative',
  },
  coverEditBtn: {
    position: 'absolute',
    right: 12,
    top: 12,
    gap: 4,
  },
  profileBody: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 10,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
    marginTop: -34,
  },
  avatarPressable: {
    position: 'relative',
  },
  avatarCameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rhythmCol: {
    flex: 1,
    paddingBottom: 6,
    gap: 5,
  },
  rhythmLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  rhythmBarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  rhythmTick: {
    flex: 1,
    height: 10,
    borderRadius: 3,
  },
  identityBlock: {
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroName: {
    fontFamily: FONTS.bold,
    fontSize: 18,
  },
  emailText: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
  },
  bioText: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  statsFooter: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 2,
  },
  statCellMid: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  statVal: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
  },
  menuCard: {
    borderRadius: RADII.card,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  menuIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14.5,
  },
  menuSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.44)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    paddingBottom: 24,
    maxHeight: '88%',
    gap: 12,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: FONTS.bold,
    fontSize: 18,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    gap: 14,
    paddingBottom: 6,
  },
  avatarEditSection: {
    alignItems: 'center',
    gap: 10,
  },
  avatarActionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  uploadBtnWrap: {
    position: 'relative',
    overflow: 'hidden',
  },
  presetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  presetAvatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetEmoji: {
    fontSize: 18,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  textInput: {
    height: 44,
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    fontFamily: FONTS.medium,
    fontSize: 14.5,
  },
  goalChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  goalChip: {
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  goalChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
  },
  saveBtn: {
    height: 46,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
});

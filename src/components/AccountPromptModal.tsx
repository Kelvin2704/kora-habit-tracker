import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Cloud, Flame, LockOpen, Mail, Sparkles, Users, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import {
  FONTS,
  getOutlinedBrandStyle,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { AccountPromptTrigger } from '../types/habit';
import { SegmentedControl } from './SegmentedControl';

function getTriggerMeta(trigger: AccountPromptTrigger, dict: ReturnType<typeof getDict>) {
  switch (trigger) {
    case 'milestone_3_days':
      return {
        title: dict.promptMilestoneDaysTitle,
        body: dict.promptMilestoneDaysBody,
        Icon: Flame,
      };
    case 'limit_5_habits':
      return {
        title: dict.promptLimitTitle,
        body: dict.promptLimitBody,
        Icon: LockOpen,
      };
    case 'community':
      return {
        title: dict.promptCommunityTitle,
        body: dict.promptCommunityBody,
        Icon: Users,
      };
    default:
      return {
        title: dict.promptMilestoneHabitsTitle,
        body: dict.promptMilestoneHabitsBody,
        Icon: Sparkles,
      };
  }
}

export const AccountPromptModal: React.FC = () => {
  const {
    state,
    theme,
    activeHabits,
    accountPromptTrigger,
    dismissAccountPrompt,
    getOverallStreak,
    signInGoogle,
    signInEmail,
    signUpEmail,
  } = useKora();

  const [emailOpen, setEmailOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  useEffect(() => {
    if (accountPromptTrigger) {
      setFeedback(null);
      setLoading(false);
    }
  }, [accountPromptTrigger]);

  if (!accountPromptTrigger) return null;

  const dict = getDict(state.settings.language);
  const { title, body, Icon } = getTriggerMeta(accountPromptTrigger, dict);
  const streak = getOverallStreak();

  const handleGoogleAuth = async () => {
    setFeedback(null);
    setLoading(true);
    const res = await signInGoogle();
    setLoading(false);
    if (res.error) {
      setFeedback({ kind: 'error', text: res.error });
    }
  };

  const handleEmailAuth = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || password.length < 6) {
      setFeedback({
        kind: 'error',
        text: `${dict.authEmailPlaceholder.replace('...', '')} & ${dict.authPasswordPlaceholder.replace('...', '')}`,
      });
      return;
    }
    setFeedback(null);
    setLoading(true);
    if (authMode === 'signin') {
      const res = await signInEmail(cleanEmail, password);
      setLoading(false);
      if (res.error) {
        setFeedback({ kind: 'error', text: res.error });
      }
    } else {
      const res = await signUpEmail(cleanEmail, password);
      setLoading(false);
      if (res.error) {
        setFeedback({ kind: 'error', text: res.error });
      } else if (res.needsConfirmation) {
        setFeedback({
          kind: 'info',
          text: dict.authCheckEmailNotice(cleanEmail),
        });
      }
    }
  };

  return (
    <Modal
      visible={!!accountPromptTrigger}
      transparent
      animationType="fade"
      onRequestClose={() => dismissAccountPrompt(4)}
    >
      <Pressable style={styles.backdrop} onPress={() => dismissAccountPrompt(4)}>
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: theme.surfaceHover }]} />

          <Pressable
            accessibilityRole="button"
            onPress={() => dismissAccountPrompt(4)}
            style={[
              styles.closeBtn,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              { backgroundColor: theme.surfaceSubtle },
            ]}
          >
            <X size={17} color={theme.textSecondary} strokeWidth={2.2} />
          </Pressable>

          <ScrollView
            style={{ width: '100%' }}
            contentContainerStyle={styles.scrollInner}
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.iconBadge, { backgroundColor: theme.brandLight }]}>
              <Icon size={24} color={theme.brand} strokeWidth={2.1} />
            </View>

            <Text style={[styles.title, { color: theme.textPrimary }]}>{title}</Text>
            <Text style={[styles.body, { color: theme.textSecondary }]}>{body}</Text>

            <View style={[styles.statsPill, { backgroundColor: theme.surfaceSubtle }]}>
              <Cloud size={14} color={theme.brand} strokeWidth={2.1} />
              <Text style={[styles.statsText, { color: theme.textPrimary }]}>
                {dict.promptLocalStats(activeHabits.length, streak)}
              </Text>
            </View>

            {accountPromptTrigger === 'limit_5_habits' && (
              <Text style={[styles.limitTip, { color: theme.textSecondary }]}>
                {dict.promptLimitTip}
              </Text>
            )}

            <Pressable
              accessibilityRole="button"
              disabled={loading}
              onPress={handleGoogleAuth}
              style={({ pressed }) => ({
                width: '100%',
                marginTop: 6,
                opacity: loading ? 0.65 : pressed ? 0.88 : 1,
              })}
            >
              <LinearGradient
                colors={['#0F766E', '#10B981']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryBtn}
              >
                {loading && !emailOpen ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryText}>{dict.promptPrimaryCta}</Text>
                )}
              </LinearGradient>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setEmailOpen((prev) => !prev);
                setFeedback(null);
              }}
              style={({ pressed }) => [
                styles.emailToggleBtn,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                emailOpen
                  ? getOutlinedBrandStyle(theme)
                  : { backgroundColor: theme.surfaceSubtle },
                { opacity: pressed ? 0.78 : 1 },
              ]}
            >
              <Mail size={14} color={emailOpen ? theme.brand : theme.textSecondary} strokeWidth={2.1} />
              <Text
                style={[
                  styles.emailToggleText,
                  { color: emailOpen ? theme.brand : theme.textPrimary },
                ]}
              >
                {dict.authOrEmailToggle}
              </Text>
            </Pressable>

            {emailOpen && (
              <View style={[styles.emailCard, { backgroundColor: theme.surfaceSubtle }]}>
                <SegmentedControl<'signin' | 'signup'>
                  theme={theme}
                  compact
                  value={authMode}
                  onChange={setAuthMode}
                  options={[
                    { value: 'signin', label: dict.authSignInTab },
                    { value: 'signup', label: dict.authSignUpTab },
                  ]}
                />

                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder={dict.authEmailPlaceholder}
                  placeholderTextColor={theme.textSecondary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[
                    styles.authInput,
                    { backgroundColor: theme.card, color: theme.textPrimary },
                  ]}
                />

                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder={dict.authPasswordPlaceholder}
                  placeholderTextColor={theme.textSecondary}
                  secureTextEntry
                  autoCapitalize="none"
                  style={[
                    styles.authInput,
                    { backgroundColor: theme.card, color: theme.textPrimary },
                  ]}
                />

                <Pressable
                  accessibilityRole="button"
                  disabled={loading}
                  onPress={handleEmailAuth}
                  style={({ pressed }) => [
                    styles.emailSubmitBtn,
                    WEB_EASE_TRANSITION,
                    Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                    getOutlinedBrandStyle(theme),
                    { opacity: loading ? 0.65 : pressed ? 0.78 : 1 },
                  ]}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color={theme.brand} />
                  ) : (
                    <Text style={[styles.emailSubmitText, { color: theme.brand }]}>
                      {authMode === 'signin'
                        ? dict.authSubmitSignIn
                        : dict.authSubmitSignUp}
                    </Text>
                  )}
                </Pressable>
              </View>
            )}

            {feedback && (
              <Text
                style={[
                  styles.feedbackText,
                  {
                    color:
                      feedback.kind === 'error' ? theme.danger : theme.brand,
                  },
                ]}
              >
                {feedback.text}
              </Text>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={() => dismissAccountPrompt(4)}
              style={({ pressed }) => [
                styles.laterBtn,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  backgroundColor: pressed ? theme.surfaceSubtle : 'transparent',
                },
              ]}
            >
              <Text style={[styles.laterText, { color: theme.textSecondary }]}>
                {dict.promptNotNow}
              </Text>
            </Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    paddingBottom: 24,
    maxHeight: '88%',
    alignItems: 'center',
    gap: 10,
  },
  scrollInner: {
    alignItems: 'center',
    gap: 10,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    marginBottom: 4,
  },
  closeBtn: {
    position: 'absolute',
    right: 20,
    top: 20,
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 19,
    textAlign: 'center',
    marginTop: 4,
  },
  body: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 360,
  },
  statsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    marginTop: 4,
  },
  statsText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
  },
  limitTip: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    maxWidth: 340,
  },
  primaryBtn: {
    width: '100%',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  laterBtn: {
    width: '100%',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  laterText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  emailToggleBtn: {
    width: '100%',
    borderRadius: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emailToggleText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
  emailCard: {
    width: '100%',
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  authInput: {
    height: 42,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
  emailSubmitBtn: {
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailSubmitText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  feedbackText: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 340,
  },
});

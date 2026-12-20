import React from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Cloud, Flame, LockOpen, Sparkles, Users, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import { FONTS, getBlurBackdropStyle, RADII, WEB_EASE_TRANSITION } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { AccountPromptTrigger } from '../types/habit';

interface AccountPromptModalProps {
  onOpenAuth: () => void;
}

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

export const AccountPromptModal: React.FC<AccountPromptModalProps> = ({
  onOpenAuth,
}) => {
  const {
    state,
    theme,
    activeHabits,
    accountPromptTrigger,
    dismissAccountPrompt,
    getOverallStreak,
  } = useKora();

  if (!accountPromptTrigger) return null;

  const dict = getDict(state.settings.language);
  const { title, body, Icon } = getTriggerMeta(accountPromptTrigger, dict);
  const streak = getOverallStreak();

  const handleGoToAuth = () => {
    dismissAccountPrompt(0);
    onOpenAuth();
  };

  return (
    <Modal
      visible={!!accountPromptTrigger}
      transparent
      animationType="fade"
      onRequestClose={() => dismissAccountPrompt(4)}
    >
      <Pressable
        style={[styles.backdrop, getBlurBackdropStyle(theme.isDark)]}
        onPress={() => dismissAccountPrompt(4)}
      >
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
            onPress={handleGoToAuth}
            style={({ pressed }) => [
              WEB_EASE_TRANSITION,
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
              {
                width: '100%',
                marginTop: 6,
                opacity: pressed ? 0.88 : 1,
              },
            ]}
          >
            <LinearGradient
              colors={theme.brandGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryText}>{dict.guestSyncCta}</Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => dismissAccountPrompt(4)}
            style={({ pressed }) => [
              styles.laterBtn,
              WEB_EASE_TRANSITION,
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
    borderTopLeftRadius: RADII.sheet,
    borderTopRightRadius: RADII.sheet,
    padding: 16,
    paddingBottom: 24,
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
    right: 16,
    top: 16,
    width: 34,
    height: 34,
    borderRadius: 999,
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
});
